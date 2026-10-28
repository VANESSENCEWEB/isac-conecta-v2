-- =============================================================================
-- 014 · PAINEL DE IMPACTO (Etapa 11, RF36)
--
-- Para que serve:
--   A função painel_de_impacto devolve SÓ NÚMEROS SOMADOS para a equipe do ISAC:
--   nada de nome, telefone ou texto de ninguém (LGPD).
--     • anúncios no ar, na fila e com ajuste pedido;
--     • denúncias abertas (quantos anúncios estão denunciados);
--     • contas novas no mês, total de contas e comércios verificados;
--     • destaques ativos e a receita do mês com destaques, comparada à meta de R$ 2.000;
--     • convites: quantos foram mandados e quantos viraram anúncio no mês;
--     • as categorias com mais anúncios no ar.
--   Por que uma função e não uma "view": a função confere QUEM pergunta (só a equipe).
--   Uma view comum rodaria com a permissão do dono do banco e mostraria para todos.
--
-- Receita do mês: soma dos destaques aprovados (ativos ou já expirados) que começaram
-- neste mês. Destaque recusado ou ainda em análise não conta. O pagamento é simulado (D08).
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 013.
-- Testes: supabase/testes/painel_testes.sql
-- =============================================================================

create or replace function public.painel_de_impacto()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  -- Começo do mês no horário do Recife (o banco guarda em UTC).
  v_inicio_do_mes timestamptz := date_trunc('month', now() at time zone 'America/Recife') at time zone 'America/Recife';
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC vê o painel.' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'atualizado_em', now(),
    'meta_mensal', 2000,

    'anuncios_no_ar',  (select count(*) from public.anuncios where status = 'ativo'),
    'na_fila',         (select count(*) from public.anuncios where status = 'pendente'),
    'pedem_ajuste',    (select count(*) from public.anuncios where status = 'ajuste'),
    'anuncios_no_mes', (select count(*) from public.anuncios where criado_em >= v_inicio_do_mes),

    'anuncios_denunciados', (select count(distinct anuncio_id) from public.denuncias where status = 'aberta'),

    'contas_total',         (select count(*) from public.perfis),
    'contas_novas_no_mes',  (select count(*) from public.perfis where criado_em >= v_inicio_do_mes),
    'comercios_verificados', (select count(*) from public.perfis where verificado),

    'destaques_ativos', (select count(*) from public.destaques where status = 'ativo' and fim > now()),
    'receita_do_mes',   (select coalesce(sum(valor), 0) from public.destaques
                         where status in ('ativo', 'expirado') and inicio >= v_inicio_do_mes),

    'convites_mandados_no_mes', (select count(*) from public.convites
                                 where convidado_em >= v_inicio_do_mes),
    'convites_aceitos_no_mes',  (select count(*) from public.convites
                                 where status = 'aceito' and respondido_em >= v_inicio_do_mes),

    'categorias', coalesce((
      select jsonb_agg(jsonb_build_object('slug', c.slug, 'nome', c.nome, 'anuncios', c.total) order by c.total desc, c.nome)
      from (
        select cat.slug, cat.nome, count(a.id) as total
        from public.categorias cat
        left join public.anuncios a on a.categoria_id = cat.id and a.status = 'ativo'
        group by cat.slug, cat.nome
      ) c
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.painel_de_impacto() from public, anon;
grant execute on function public.painel_de_impacto() to authenticated;
