-- =============================================================================
-- TESTES DO LIMITE DA IA (migration 007)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 007 e do seed.sql. Não muda nada no banco.
-- (Funciona igual ao rls_testes.sql: veja a explicação no começo daquele arquivo.)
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
begin
  insert into resultado_testes (teste, resultado, detalhe)
  values (p_teste,
          case when p_msg = 'resultado:OK' then 'OK'
               when p_msg not like 'resultado:%' and p_barrar_e_bom then 'OK'
               else 'FALHOU' end,
          case when p_msg = 'resultado:OK' then '' else replace(p_msg, 'resultado:', '') end);
end;
$$;

do $$
declare
  v_maria uuid := '00000000-0000-4000-a000-000000000002';
  v_ana   uuid := '00000000-0000-4000-a000-000000000003';
  a integer;
  b integer;
  c integer;
  n integer;
begin
  begin
    perform pg_temp.como('authenticated', v_maria);
    a := public.contar_uso_ia();
    b := public.contar_uso_ia();
    perform pg_temp.como('authenticated', v_ana);
    c := public.contar_uso_ia();
    if a = 1 and b = 2 and c = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:contou % / % / %', a, b, c;
  exception when others then
    perform pg_temp.anotar('Conta as análises do dia, separado por pessoa', sqlerrm);
  end;

  begin
    perform pg_temp.como('anon', null);
    perform public.contar_uso_ia();
    raise exception 'resultado:visitante usou a contagem';
  exception when others then
    perform pg_temp.anotar('Visitante não usa a IA', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.contar_uso_ia();
    select count(*) into n from public.uso_ia;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:morador leu % linhas da tabela', n;
  exception when others then
    perform pg_temp.anotar('Ninguém lê a tabela de uso pela API', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.uso_ia set analises = 0;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:morador zerou o próprio contador';
  exception when others then
    perform pg_temp.anotar('Ninguém zera o contador pela API', sqlerrm, true);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
