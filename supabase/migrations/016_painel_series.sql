-- =============================================================================
-- 016 · PAINEL DE GESTÃO: SÉRIES PARA OS GRÁFICOS (Etapa 1 do painel novo)
--
-- Para que serve:
--   A função painel_series devolve os números DIA A DIA e MÊS A MÊS que o painel
--   desenha em gráficos. Igual à 014: SÓ NÚMEROS SOMADOS, nada de nome, telefone
--   ou texto de ninguém (LGPD). Só a equipe do ISAC consegue chamar.
--
--   • por_dia (últimos p_dias dias, inclusive hoje, no horário do Recife):
--       anuncios      → anúncios criados naquele dia
--       no_ar         → desses, quantos estão no ar hoje
--       contas        → contas novas naquele dia
--       importados    → anúncios do grupo que a equipe importou (convites criados)
--   • receita_por_mes (últimos 6 meses): soma dos destaques aprovados que começaram no mês
--   • funil_convites (últimos p_dias dias): importados → convidados → aceitos
--   • origem (últimos p_dias dias): anúncios colados x importados do grupo
--   • fila_mais_antiga_horas: há quantas horas o anúncio mais antigo espera na fila
--     (null se a fila está vazia). Usado no sino de avisos.
--
-- Por que uma função e não uma "view": a função confere QUEM pergunta (só a equipe).
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 015.
-- Testes: supabase/testes/painel_series_testes.sql
--
-- Para estudar:
--   generate_series(início, fim, '1 day') → cria uma linha por dia, mesmo nos dias
--     sem nada (assim o gráfico não "pula" dias vazios).
--   (data at time zone 'America/Recife')::date → o dia como o Recife vê, não em UTC.
-- =============================================================================

create or replace function public.painel_series(p_dias integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hoje        date := (now() at time zone 'America/Recife')::date;
  v_dias        integer := least(greatest(coalesce(p_dias, 30), 7), 120);  -- entre 7 e 120 dias
  v_primeiro    date;
  v_inicio      timestamptz;
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC vê o painel.' using errcode = '42501';
  end if;

  v_primeiro := v_hoje - (v_dias - 1);
  v_inicio   := v_primeiro::timestamp at time zone 'America/Recife';

  return jsonb_build_object(
    'atualizado_em', now(),
    'dias', v_dias,

    -- Uma linha por dia, do mais antigo para hoje.
    'por_dia', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'dia',        d.dia,
        'anuncios',   coalesce(a.total, 0),
        'no_ar',      coalesce(a.no_ar, 0),
        'contas',     coalesce(p.total, 0),
        'importados', coalesce(c.total, 0)
      ) order by d.dia), '[]'::jsonb)
      from (select generate_series(v_primeiro, v_hoje, interval '1 day')::date as dia) d
      left join (
        select (criado_em at time zone 'America/Recife')::date as dia,
               count(*) as total,
               count(*) filter (where status = 'ativo') as no_ar
        from public.anuncios
        where criado_em >= v_inicio
        group by 1
      ) a on a.dia = d.dia
      left join (
        select (criado_em at time zone 'America/Recife')::date as dia, count(*) as total
        from public.perfis
        where criado_em >= v_inicio
        group by 1
      ) p on p.dia = d.dia
      left join (
        select (criado_em at time zone 'America/Recife')::date as dia, count(*) as total
        from public.convites
        where criado_em >= v_inicio
        group by 1
      ) c on c.dia = d.dia
    ),

    -- Receita dos últimos 6 meses (o mês atual entra, mesmo incompleto).
    'receita_por_mes', (
      select coalesce(jsonb_agg(jsonb_build_object('mes', m.mes, 'receita', coalesce(r.total, 0)) order by m.mes), '[]'::jsonb)
      from (
        select generate_series(
          date_trunc('month', v_hoje) - interval '5 months',
          date_trunc('month', v_hoje),
          interval '1 month'
        )::date as mes
      ) m
      left join (
        select date_trunc('month', inicio at time zone 'America/Recife')::date as mes, sum(valor) as total
        from public.destaques
        where status in ('ativo', 'expirado')
        group by 1
      ) r on r.mes = m.mes
    ),

    -- Funil dos convites do período (cada etapa conta quem chegou até ela).
    'funil_convites', (
      select jsonb_build_object(
        'importados', count(*),
        'convidados', count(*) filter (where status in ('convidado', 'aceito', 'recusado') or convidado_em is not null),
        'aceitos',    count(*) filter (where status = 'aceito')
      )
      from public.convites
      where criado_em >= v_inicio
    ),

    -- De onde vieram os anúncios do período.
    'origem', (
      select jsonb_build_object(
        'colado',    count(*) filter (where origem = 'colado'),
        'importado', count(*) filter (where origem = 'importado')
      )
      from public.anuncios
      where criado_em >= v_inicio
    ),

    'fila_mais_antiga_horas', (
      select floor(extract(epoch from now() - min(criado_em)) / 3600)::integer
      from public.anuncios
      where status = 'pendente'
    )
  );
end;
$$;

revoke execute on function public.painel_series(integer) from public, anon;
grant execute on function public.painel_series(integer) to authenticated;
