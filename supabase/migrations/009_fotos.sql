-- =============================================================================
-- 009 · FOTOS DOS ANÚNCIOS (Etapa 9f)
--
-- Para que serve:
--   1. Cria a "pasta" de fotos no Supabase Storage (o bucket "anuncios"), com limite
--      de 1 MB por foto e só WebP ou JPEG. O app já manda a foto reduzida e em WebP.
--   2. Cada pessoa só envia e apaga fotos dentro da própria pasta (o id da conta).
--   3. O caminho guardado em anuncio_fotos é conferido: só fotos do próprio site
--      ("/fotos/...", usadas na demo) ou da pasta da própria pessoa no Storage.
--      Assim ninguém coloca no anúncio uma imagem de outro site.
--   4. Foto nova ou removida num anúncio que já estava no ar volta para a análise.
--   5. D19: produtos e imóveis só são aprovados com pelo menos 1 foto.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 008.
-- Testes: supabase/testes/fotos_testes.sql
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. O bucket "anuncios": público para ver (a vitrine é pública), com limites.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('anuncios', 'anuncios', true, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update
set public             = excluded.public,
    file_size_limit    = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;


-- -----------------------------------------------------------------------------
-- 2. Regras do Storage: cada pessoa mexe só na própria pasta.
--    O primeiro pedaço do caminho ("<id da conta>/<arquivo>.webp") é a pasta.
-- -----------------------------------------------------------------------------
drop policy if exists "anuncios: envia na própria pasta" on storage.objects;
create policy "anuncios: envia na própria pasta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'anuncios'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "anuncios: vê a própria pasta" on storage.objects;
create policy "anuncios: vê a própria pasta"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'anuncios'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or privado.eh_moderador())
  );

drop policy if exists "anuncios: apaga da própria pasta" on storage.objects;
create policy "anuncios: apaga da própria pasta"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'anuncios'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or privado.eh_moderador())
  );


-- -----------------------------------------------------------------------------
-- 3. O caminho da foto: formato conferido e, para quem não é da equipe,
--    a pasta tem que ser a da própria pessoa.
-- -----------------------------------------------------------------------------
alter table public.anuncio_fotos drop constraint if exists anuncio_fotos_caminho_formato;
alter table public.anuncio_fotos add constraint anuncio_fotos_caminho_formato check (
  caminho ~ '^/fotos/[a-z0-9-]+\.(jpg|jpeg|png|webp)$'
  or caminho ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg)$'
);

create or replace function privado.conferir_caminho_da_foto()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.eh_sistema() or privado.eh_moderador() then
    return new;
  end if;

  if split_part(new.caminho, '/', 1) <> (select auth.uid())::text then
    raise exception 'A foto precisa estar na sua pasta.';
  end if;

  return new;
end;
$$;

drop trigger if exists anuncio_fotos_caminho on public.anuncio_fotos;
create trigger anuncio_fotos_caminho
  before insert or update of caminho on public.anuncio_fotos
  for each row execute function privado.conferir_caminho_da_foto();


-- -----------------------------------------------------------------------------
-- 4. Mexeu nas fotos de um anúncio no ar (ou com ajuste pedido)? Volta para a análise.
--    "security definer" porque a regra muda o status, que a pessoa não muda sozinha.
-- -----------------------------------------------------------------------------
create or replace function privado.fotos_voltam_para_analise()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_anuncio uuid := coalesce(new.anuncio_id, old.anuncio_id);
begin
  if public.eh_sistema() or privado.eh_moderador() then
    return null;
  end if;

  update public.anuncios
  set status = 'pendente'
  where id = v_anuncio
    and status in ('ativo', 'ajuste');

  return null;
end;
$$;

drop trigger if exists anuncio_fotos_analise on public.anuncio_fotos;
create trigger anuncio_fotos_analise
  after insert or delete on public.anuncio_fotos
  for each row execute function privado.fotos_voltam_para_analise();

revoke execute on function privado.conferir_caminho_da_foto() from public, anon, authenticated;
revoke execute on function privado.fotos_voltam_para_analise() from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- 5. D19: aprovar produto ou imóvel exige pelo menos 1 foto.
--    É a mesma função da 008, com a conferência nova no passo 4b.
-- -----------------------------------------------------------------------------
create or replace function public.moderar_anuncio(
  p_anuncio_id uuid,
  p_acao       text,
  p_motivo     text default null,
  p_mensagem   text default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_status_atual text;
  v_status_novo  text;
  v_categoria    text;
  v_motivo       text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_mensagem     text := nullif(btrim(coalesce(p_mensagem, '')), '');
begin
  -- 1. Só a equipe do ISAC
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC pode moderar anúncios.' using errcode = '42501';
  end if;

  -- 2. A ação precisa ser uma das três
  if p_acao not in ('aprovar', 'ajuste', 'recusar') then
    raise exception 'Ação inválida. Use aprovar, ajuste ou recusar.';
  end if;

  -- 3. Pedir ajuste e Recusar: motivo e mensagem obrigatórios (RF33)
  if p_acao in ('ajuste', 'recusar') and (v_motivo is null or v_mensagem is null) then
    raise exception 'Escolha o motivo e escreva a mensagem para quem anunciou.';
  end if;

  if char_length(coalesce(v_motivo, '')) > 120 or char_length(coalesce(v_mensagem, '')) > 500 then
    raise exception 'O motivo vai até 120 caracteres e a mensagem até 500.';
  end if;

  -- 4. Trava a linha do anúncio até o fim (evita duas decisões ao mesmo tempo)
  select a.status, c.slug into v_status_atual, v_categoria
  from public.anuncios a
  join public.categorias c on c.id = a.categoria_id
  where a.id = p_anuncio_id
  for update of a;

  if not found then
    raise exception 'Anúncio não encontrado.';
  end if;

  if v_status_atual <> 'pendente' then
    raise exception 'Este anúncio já foi decidido (está "%"). Atualize a fila.', v_status_atual;
  end if;

  -- 4b. D19: produto e imóvel só vão ao ar com foto
  if p_acao = 'aprovar'
     and v_categoria in ('produtos', 'imoveis')
     and not exists (select 1 from public.anuncio_fotos f where f.anuncio_id = p_anuncio_id) then
    raise exception 'Produtos e imóveis precisam de pelo menos 1 foto. Peça um ajuste com o motivo "Falta foto".';
  end if;

  v_status_novo := case p_acao
    when 'aprovar' then 'ativo'
    when 'ajuste'  then 'ajuste'
    else 'recusado'
  end;

  -- 5. Muda o anúncio. Ao aprovar, apaga motivo e mensagem antigos.
  update public.anuncios
  set status             = v_status_novo,
      motivo_moderacao   = case when p_acao = 'aprovar' then null else v_motivo end,
      mensagem_moderacao = case when p_acao = 'aprovar' then null else v_mensagem end
  where id = p_anuncio_id;

  -- 6. Registra quem decidiu o quê
  insert into public.moderacao_log (anuncio_id, moderador_id, acao, motivo, mensagem)
  values (p_anuncio_id, (select auth.uid()), p_acao, v_motivo, v_mensagem);

  return v_status_novo;
end;
$$;

revoke execute on function public.moderar_anuncio(uuid, text, text, text) from public, anon;
grant execute on function public.moderar_anuncio(uuid, text, text, text) to authenticated;
