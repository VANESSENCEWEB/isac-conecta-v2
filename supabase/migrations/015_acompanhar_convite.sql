-- =============================================================================
-- 015 · O LINK DO CONVITE CONTINUA FUNCIONANDO DEPOIS DO "PUBLICAR"
--
-- Antes: depois que o dono aceitava, o link /convite/CODIGO dizia "não vale mais".
-- Agora:  o mesmo link vira a página de acompanhamento do anúncio:
--           • "Aguardando revisão do ISAC"  (anúncio pendente)
--           • "Publicado na vitrine"         (anúncio no ar)
--           • "A equipe pediu um ajuste"     (só o dono vê)
--
-- Nada muda nas tabelas. Só a função public.ver_convite foi reescrita.
-- Continua valendo (005): o nome no grupo, o telefone e o texto original são
-- apagados no aceite. O convite guarda só o elo com o anúncio (anuncio_id).
--
-- Quem vê o quê:
--   ANTES de aceitar (convite em aberto)
--     • qualquer pessoa com o link: os anúncios do convite, como no 005;
--     • "e_seu" e o primeiro nome: só quem ENTROU com o telefone do convite.
--   DEPOIS de aceitar
--     • o dono (quem publicou): todos os anúncios, com a situação de cada um;
--     • outra pessoa (o link foi compartilhado no grupo): só os anúncios JÁ PUBLICADOS.
--       Os que ainda estão em revisão aparecem só como um número ("1 em revisão"),
--       sem título nem preço. Assim ninguém usa o link para espalhar um anúncio
--       que a equipe do ISAC ainda não conferiu.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- Ordem: depois do 014. Testes: supabase/testes/acompanhar_convite_testes.sql
-- =============================================================================


-- Primeiro nome de uma conta (para a saudação "Oi, Maria!").
-- Recebe o id da conta. Devolve o primeiro nome, ou null.
create or replace function privado.primeiro_nome(p_perfil_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select nullif(split_part(trim(p.nome), ' ', 1), '')
  from public.perfis p
  where p.id = p_perfil_id;
$$;

revoke execute on function privado.primeiro_nome(uuid) from public, anon, authenticated;


-- Situação de um anúncio, do jeito que a página do convite mostra.
-- Recebe o status do anúncio. Devolve em_revisao, publicado, ajuste, recusado ou encerrado.
create or replace function privado.situacao_para_o_convite(p_status text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_status
           when 'pendente' then 'em_revisao'
           when 'ativo'    then 'publicado'
           else p_status
         end;
$$;

revoke execute on function privado.situacao_para_o_convite(text) from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- QUALQUER PESSOA COM O LINK: ver o convite (ou acompanhar o anúncio)
-- Recebe o código.
-- Devolve um JSON, ou null quando o link não vale (inventado, vencido, recusado,
-- ou os anúncios já foram apagados).
--
--   situacao        'aberto' (ainda dá para publicar) ou 'aceito' (já publicou)
--   e_seu           true quando quem abriu é o dono
--   nome            primeiro nome do dono, só quando e_seu
--   telefone_final  '••••0000', só quando aberto (para saber com qual número entrar)
--   expira_em       só quando aberto
--   grupo           só quando aberto
--   anuncios        a lista (veja "Quem vê o quê", no topo). Cada um tem categoria_slug
--                   (para o ícone) e, depois de aceito, a primeira foto (caminho no Storage)
--   em_revisao      quantos ainda estão em revisão (aceito)
-- -----------------------------------------------------------------------------
create or replace function public.ver_convite(p_codigo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_usuario   uuid := (select auth.uid());
  v_convite   public.convites%rowtype;
  v_dono      uuid;
  v_e_seu     boolean := false;
  v_anuncios  jsonb;
  v_revisao   integer;
begin
  if p_codigo is null or p_codigo !~ '^[0-9a-f]{32}$' then
    return null;
  end if;

  select * into v_convite from public.convites where codigo = p_codigo;
  if not found then
    return null;
  end if;

  -- ---------------- ANTES DE ACEITAR ----------------
  if v_convite.status = 'convidado' then
    if v_convite.expira_em <= now() then
      return null;
    end if;

    -- É o dono? (entrou com o mesmo telefone do convite)
    if v_usuario is not null and v_convite.telefone is not null then
      select exists (
        select 1 from public.perfis_privados pp
        where pp.id = v_usuario and pp.telefone = v_convite.telefone
      ) into v_e_seu;
    end if;

    return jsonb_build_object(
      'situacao', 'aberto',
      'e_seu', v_e_seu,
      'nome', case when v_e_seu then privado.primeiro_nome(v_usuario) end,
      'grupo', v_convite.grupo,
      'telefone_final', case when v_convite.telefone is null then null
                             else '••••' || right(v_convite.telefone, 4) end,
      'expira_em', v_convite.expira_em,
      'anuncios', (
        select jsonb_agg(jsonb_build_object(
                 'titulo', c.titulo,
                 'descricao', c.descricao,
                 'categoria', cat.nome,
                 'categoria_slug', cat.slug,
                 'preco', c.preco,
                 'tipo_preco', c.tipo_preco,
                 'bairro', c.bairro
               ) order by c.criado_em)
        from public.convites c
        join public.categorias cat on cat.id = c.categoria_id
        where c.status = 'convidado'
          and c.expira_em > now()
          and (c.id = v_convite.id
               or (v_convite.telefone is not null and c.telefone = v_convite.telefone))
      )
    );
  end if;

  -- ---------------- DEPOIS DE ACEITAR ----------------
  if v_convite.status <> 'aceito' or v_convite.anuncio_id is null then
    return null;  -- rascunho, recusado, ou o anúncio foi apagado
  end if;

  select a.autor_id into v_dono from public.anuncios a where a.id = v_convite.anuncio_id;
  if v_dono is null then
    return null;
  end if;
  v_e_seu := v_usuario is not null and v_usuario = v_dono;

  -- Os anúncios aceitos juntos: mesmo dono e mesma hora do aceite
  -- (o aceite cria todos na mesma transação, então respondido_em é igual).
  with juntos as (
    select a.id, a.titulo, a.preco, a.tipo_preco, a.bairro, a.status, cat.nome as categoria,
           cat.slug as categoria_slug, c.criado_em,
           -- a primeira foto do anúncio (se a pessoa já colocou), para o card ficar igual ao da vitrine
           (select f.caminho from public.anuncio_fotos f where f.anuncio_id = a.id order by f.ordem limit 1) as foto
    from public.convites c
    join public.anuncios a     on a.id = c.anuncio_id
    join public.categorias cat on cat.id = a.categoria_id
    where c.status = 'aceito'
      and c.respondido_em = v_convite.respondido_em
      and a.autor_id = v_dono
  )
  select
    jsonb_agg(jsonb_build_object(
      'anuncio_id', j.id,
      'titulo', j.titulo,
      'categoria', j.categoria,
      'categoria_slug', j.categoria_slug,
      'foto', j.foto,
      'preco', j.preco,
      'tipo_preco', j.tipo_preco,
      'bairro', j.bairro,
      'situacao', privado.situacao_para_o_convite(j.status)
    ) order by j.criado_em) filter (where v_e_seu or j.status = 'ativo'),
    count(*) filter (where j.status = 'pendente')
  into v_anuncios, v_revisao
  from juntos j;

  return jsonb_build_object(
    'situacao', 'aceito',
    'e_seu', v_e_seu,
    'nome', case when v_e_seu then privado.primeiro_nome(v_usuario) end,
    'anuncios', coalesce(v_anuncios, '[]'::jsonb),
    'em_revisao', coalesce(v_revisao, 0)
  );
end;
$$;

-- "create or replace" mantém as permissões do 005, mas repetimos para ficar claro.
revoke execute on function public.ver_convite(text) from public, anon, authenticated;
grant execute on function public.ver_convite(text) to anon, authenticated;
