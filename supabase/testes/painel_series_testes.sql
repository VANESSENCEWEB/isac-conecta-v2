-- =============================================================================
-- TESTES DAS SÉRIES DO PAINEL (migration 016)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run ("Run without RLS").
-- Precisa das migrations 001 a 016 e do seed.sql. Não muda nada no banco:
-- cada teste termina com um "raise", que desfaz o que ele fez.
-- =============================================================================

create temp table if not exists resultado_testes (n serial, teste text, resultado text, detalhe text);
truncate resultado_testes;

create or replace function pg_temp.como(p_papel text, p_id uuid)
returns void language plpgsql as $$
begin
  execute format('set local role %I', p_papel);
  perform set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', p_papel)::text end, true);
end;
$$;

create or replace function pg_temp.anotar(p_teste text, p_msg text, p_barrar_e_bom boolean default false)
returns void language plpgsql as $$
declare
  v_ok boolean := p_msg = 'resultado:OK' or (p_barrar_e_bom and p_msg not like 'resultado:%');
begin
  insert into resultado_testes (teste, resultado, detalhe)
  values (p_teste, case when v_ok then 'OK' else 'FALHOU' end, replace(p_msg, 'resultado:', ''));
end;
$$;

do $$
declare
  v_moderador uuid := '00000000-0000-4000-a000-000000000001';
  v_maria     uuid := '00000000-0000-4000-a000-000000000002';
  v_s         jsonb;
  v_esperado  bigint;
  v_texto     text;
begin
  -- 1. A equipe recebe uma linha por dia (30 por padrão), terminando hoje
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_s := public.painel_series();
    if jsonb_array_length(v_s->'por_dia') = 30
       and (v_s->'por_dia'->29->>'dia')::date = (now() at time zone 'America/Recife')::date then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:veio % dias', jsonb_array_length(v_s->'por_dia');
  exception when others then
    perform pg_temp.anotar('Equipe recebe 30 dias, terminando hoje', sqlerrm);
  end;

  -- 2. O período fica entre 7 e 120 dias
  begin
    perform pg_temp.como('authenticated', v_moderador);
    if jsonb_array_length(public.painel_series(3)->'por_dia') = 7
       and jsonb_array_length(public.painel_series(999)->'por_dia') = 120 then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:limites errados';
  exception when others then
    perform pg_temp.anotar('Período fica entre 7 e 120 dias', sqlerrm);
  end;

  -- 3. Morador não vê
  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.painel_series();
    raise exception 'resultado:a moradora viu as séries';
  exception when others then
    perform pg_temp.anotar('Morador não vê as séries', sqlerrm, true);
  end;

  -- 4. Visitante não vê
  begin
    perform pg_temp.como('anon', null);
    perform public.painel_series();
    raise exception 'resultado:o visitante viu as séries';
  exception when others then
    perform pg_temp.anotar('Visitante não vê as séries', sqlerrm, true);
  end;

  -- 5. A soma dos anúncios por dia bate com a tabela (mesmo período)
  begin
    select count(*) into v_esperado from public.anuncios
    where criado_em >= ((now() at time zone 'America/Recife')::date - 29)::timestamp at time zone 'America/Recife';
    perform pg_temp.como('authenticated', v_moderador);
    select sum((d->>'anuncios')::int) into v_esperado from jsonb_array_elements(public.painel_series()->'por_dia') d
    having sum((d->>'anuncios')::int) = v_esperado;
    if v_esperado is not null then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:a soma por dia não bate';
  exception when others then
    perform pg_temp.anotar('Soma dos anúncios por dia bate com a tabela', sqlerrm);
  end;

  -- 6. Receita: 6 meses, e um destaque aprovado hoje entra no mês atual
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_s := public.painel_series()->'receita_por_mes';
    v_esperado := (v_s->5->>'receita')::numeric;
    reset role;
    insert into public.destaques (anuncio_id, perfil_id, plano, valor, status, inicio, fim, aceitou_termo_destaque_em)
    values ('10000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000010', 'Mensal', 30, 'ativo', now(), now() + interval '30 days', now());
    perform pg_temp.como('authenticated', v_moderador);
    v_s := public.painel_series()->'receita_por_mes';
    if jsonb_array_length(v_s) = 6 and (v_s->5->>'receita')::numeric = v_esperado + 30 then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:receita %', v_s;
  exception when others then
    perform pg_temp.anotar('Receita: 6 meses e o destaque de hoje entra no mês atual', sqlerrm);
  end;

  -- 7. Só números: nada de nome, telefone ou texto
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_texto := public.painel_series()::text;
    if v_texto !~ '[0-9]{10,}' and v_texto not like '%Maria%' and v_texto not like '%Lúcia%' then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:as séries têm dado pessoal';
  exception when others then
    perform pg_temp.anotar('Séries só têm números somados (LGPD)', sqlerrm);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
