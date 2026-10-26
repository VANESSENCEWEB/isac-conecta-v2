-- =============================================================================
-- 010 · DENÚNCIAS (Etapa 9b)
--
-- Para que serve:
--   1. denunciar_anuncio: qualquer pessoa (até sem conta) denuncia um anúncio no ar,
--      escolhendo o motivo (RF07). Proteções contra abuso:
--        • só anúncio "ativo" e não dá para denunciar o próprio anúncio;
--        • quem tem conta só tem 1 denúncia aberta por anúncio;
--        • visitante sem conta: no máximo 20 denúncias abertas por anúncio.
--   2. RN09 mais justa: o anúncio só sai do ar sozinho com 3 denúncias de
--      CONTAS DIFERENTES. Denúncia de visitante vai para a equipe, mas não derruba
--      o anúncio sozinha (senão qualquer um tirava um anúncio do ar sem conta).
--   3. resolver_denuncias: a equipe decide (RF34):
--        • "manter": fecha as denúncias e, se o anúncio saiu do ar pela RN09, ele volta;
--        • "retirar": o anúncio fica "recusado", com motivo e mensagem para o dono.
--      Tudo fica no histórico (moderacao_log).
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 009.
-- Testes: supabase/testes/denuncias_testes.sql
-- =============================================================================

-- Os motivos aceitos (os mesmos da tela, em src/utils/denuncias.js).
create or replace function privado.motivo_de_denuncia_valido(p_motivo text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_motivo in (
    'Golpe ou fraude',
    'Item proibido',
    'Informação falsa ou enganosa',
    'Anúncio repetido',
    'Conteúdo ofensivo',
    'Usa dados de outra pessoa',
    'Outro motivo'
  );
$$;


-- -----------------------------------------------------------------------------
-- 1. Denunciar
-- "security definer" porque o visitante não tem permissão de gravar na tabela:
-- ele só passa pela porta desta função, que confere tudo antes.
-- -----------------------------------------------------------------------------
create or replace function public.denunciar_anuncio(
  p_anuncio_id uuid,
  p_motivo     text,
  p_detalhe    text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pessoa  uuid := (select auth.uid());
  v_autor   uuid;
  v_status  text;
  v_detalhe text := nullif(btrim(coalesce(p_detalhe, '')), '');
  v_abertas integer;
begin
  if not privado.motivo_de_denuncia_valido(p_motivo) then
    raise exception 'Escolha um motivo da lista.';
  end if;

  if char_length(coalesce(v_detalhe, '')) > 500 then
    raise exception 'O detalhe pode ter até 500 caracteres.';
  end if;

  select autor_id, status into v_autor, v_status from public.anuncios where id = p_anuncio_id;

  if not found or v_status <> 'ativo' then
    raise exception 'Este anúncio não está no ar.';
  end if;

  if v_pessoa is not null and v_pessoa = v_autor then
    raise exception 'Você não pode denunciar o seu próprio anúncio.';
  end if;

  if v_pessoa is not null then
    if exists (select 1 from public.denuncias
               where anuncio_id = p_anuncio_id and perfil_id = v_pessoa and status = 'aberta') then
      raise exception 'Você já denunciou este anúncio. A equipe do ISAC vai conferir.';
    end if;
  else
    select count(*) into v_abertas from public.denuncias
    where anuncio_id = p_anuncio_id and perfil_id is null and status = 'aberta';

    if v_abertas >= 20 then
      raise exception 'Este anúncio já recebeu muitas denúncias e está com a equipe do ISAC.';
    end if;
  end if;

  insert into public.denuncias (anuncio_id, perfil_id, motivo, detalhe)
  values (p_anuncio_id, v_pessoa, p_motivo, v_detalhe);

  return 'ok';
end;
$$;

revoke execute on function public.denunciar_anuncio(uuid, text, text) from public;
grant execute on function public.denunciar_anuncio(uuid, text, text) to anon, authenticated;


-- -----------------------------------------------------------------------------
-- 2. RN09: 3 denúncias abertas de contas diferentes tiram do ar (volta para a análise)
-- -----------------------------------------------------------------------------
create or replace function public.retirar_por_denuncias()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contas integer;
begin
  select count(distinct perfil_id) into v_contas
  from public.denuncias
  where anuncio_id = new.anuncio_id
    and status = 'aberta'
    and perfil_id is not null;

  if v_contas >= 3 then
    update public.anuncios
    set status = 'pendente'
    where id = new.anuncio_id
      and status = 'ativo';

    if found then
      insert into public.moderacao_log (anuncio_id, moderador_id, acao, motivo)
      values (new.anuncio_id, null, 'retirar', 'Automático: 3 denúncias abertas (RN09)');
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.retirar_por_denuncias() from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- 3. A equipe decide sobre as denúncias de um anúncio
-- "security invoker": roda com as permissões de quem chamou; o RLS só deixa a equipe.
-- -----------------------------------------------------------------------------
create or replace function public.resolver_denuncias(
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
  v_status      text;
  v_ultima_acao text;
  v_novo        text;
  v_motivo      text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_mensagem    text := nullif(btrim(coalesce(p_mensagem, '')), '');
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC pode resolver denúncias.' using errcode = '42501';
  end if;

  if p_acao not in ('manter', 'retirar') then
    raise exception 'Ação inválida. Use manter ou retirar.';
  end if;

  if p_acao = 'retirar' and (v_motivo is null or v_mensagem is null) then
    raise exception 'Escolha o motivo e escreva a mensagem para quem anunciou.';
  end if;

  if char_length(coalesce(v_motivo, '')) > 120 or char_length(coalesce(v_mensagem, '')) > 500 then
    raise exception 'O motivo vai até 120 caracteres e a mensagem até 500.';
  end if;

  select status into v_status from public.anuncios where id = p_anuncio_id for update;

  if not found then
    raise exception 'Anúncio não encontrado.';
  end if;

  if not exists (select 1 from public.denuncias where anuncio_id = p_anuncio_id and status = 'aberta') then
    raise exception 'Este anúncio não tem denúncias abertas. Atualize a lista.';
  end if;

  if p_acao = 'retirar' then
    v_novo := 'recusado';
    update public.anuncios
    set status = 'recusado', motivo_moderacao = v_motivo, mensagem_moderacao = v_mensagem
    where id = p_anuncio_id;
  else
    -- Manter: se a RN09 tirou do ar (a última decisão foi a retirada automática), volta.
    select acao into v_ultima_acao
    from public.moderacao_log
    where anuncio_id = p_anuncio_id
    order by criado_em desc, id desc
    limit 1;

    v_novo := v_status;

    if v_status = 'pendente' and v_ultima_acao = 'retirar' then
      v_novo := 'ativo';
      update public.anuncios set status = 'ativo' where id = p_anuncio_id;
    end if;
  end if;

  update public.denuncias set status = 'resolvida'
  where anuncio_id = p_anuncio_id and status = 'aberta';

  insert into public.moderacao_log (anuncio_id, moderador_id, acao, motivo, mensagem)
  values (p_anuncio_id, (select auth.uid()), p_acao, v_motivo, v_mensagem);

  return v_novo;
end;
$$;

revoke execute on function public.resolver_denuncias(uuid, text, text, text) from public, anon;
grant execute on function public.resolver_denuncias(uuid, text, text, text) to authenticated;
