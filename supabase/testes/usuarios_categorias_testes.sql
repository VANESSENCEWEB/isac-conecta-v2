-- =============================================================================
-- TESTES DE USUÁRIOS E CATEGORIAS (migration 011)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run ("Run without RLS").
-- Precisa das migrations 001 a 011 e do seed.sql. Não muda nada no banco:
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
  v_ana       uuid := '00000000-0000-4000-a000-000000000003';
  v_lucia     uuid := '00000000-0000-4000-a000-000000000004';
  v_ate       timestamptz;
  t           text;
  n           integer;
begin
  -- 1. A equipe suspende por 7 dias, com motivo, e a pessoa lê o motivo
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_ate := public.suspender_conta(v_ana, 7, 'Anúncios repetidos depois de 2 avisos.');
    perform pg_temp.como('authenticated', v_ana);
    select motivo_suspensao into t from public.perfis_privados where id = v_ana;
    if v_ate > now() + interval '6 days' and t like 'Anúncios repetidos%' then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:ficou até % com motivo %', v_ate, t;
  exception when others then
    perform pg_temp.anotar('Equipe suspende 7 dias e a pessoa lê o motivo', sqlerrm);
  end;

  -- 2. Quem está suspenso não publica (RN10)
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.suspender_conta(v_ana, 7, 'Teste de suspensão.');
    perform pg_temp.como('authenticated', v_ana);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_ana, 1, 'Cadeira de praia', '5581999001001', 'Gaibu');
    raise exception 'resultado:a conta suspensa publicou';
  exception when others then
    perform pg_temp.anotar('Conta suspensa não publica (RN10)', sqlerrm, true);
  end;

  -- 3. Reativar devolve a publicação
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.suspender_conta(v_ana, 7, 'Teste de suspensão.');
    perform public.reativar_conta(v_ana);
    perform pg_temp.como('authenticated', v_ana);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_ana, 1, 'Cadeira de praia', '5581999001001', 'Gaibu');
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('Reativar devolve a publicação', sqlerrm);
  end;

  -- 4. Sem prazo fica até a equipe reativar
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_ate := public.suspender_conta(v_ana, null, 'Golpe confirmado pela equipe.');
    if v_ate = 'infinity'::timestamptz then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ficou até %', v_ate;
  exception when others then
    perform pg_temp.anotar('Suspensão sem prazo', sqlerrm);
  end;

  -- 5. Morador não suspende ninguém
  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.suspender_conta(v_lucia, 7, 'Não gostei dela.');
    raise exception 'resultado:uma moradora suspendeu outra';
  exception when others then
    perform pg_temp.anotar('Morador não suspende ninguém', sqlerrm, true);
  end;

  -- 6. Sem motivo não suspende
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.suspender_conta(v_ana, 7, '  ');
    raise exception 'resultado:suspendeu sem motivo';
  exception when others then
    perform pg_temp.anotar('Sem motivo não suspende', sqlerrm, true);
  end;

  -- 7. A equipe não suspende a si mesma
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.suspender_conta(v_moderador, 7, 'Teste de suspensão.');
    raise exception 'resultado:a moderadora se suspendeu';
  exception when others then
    perform pg_temp.anotar('Ninguém suspende a própria conta', sqlerrm, true);
  end;

  -- 8. Categoria desligada some para o visitante, com os anúncios dela
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.ligar_categoria(1, false);
    perform pg_temp.como('anon', null);
    select count(*) into n from public.categorias where slug = 'produtos';
    if n > 0 then raise exception 'resultado:o visitante ainda vê Produtos'; end if;
    select count(*) into n from public.anuncios a join public.categorias c on c.id = a.categoria_id where a.categoria_id = 1;
    if n > 0 then raise exception 'resultado:o visitante ainda vê % anúncios de Produtos', n; end if;
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('Categoria desligada some da vitrine', sqlerrm);
  end;

  -- 9. Anúncio novo não entra em categoria desligada
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.ligar_categoria(4, false);
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_maria, 4, 'Vaga de garçom', '5581999001001', 'Gaibu');
    raise exception 'resultado:entrou anúncio em categoria desligada';
  exception when others then
    perform pg_temp.anotar('Anúncio não entra em categoria desligada', sqlerrm, true);
  end;

  -- 10. Não dá para desligar a última categoria ligada
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.ligar_categoria(id, false) from public.categorias where id <> 6;
    perform public.ligar_categoria(6, false);
    raise exception 'resultado:desligou todas';
  exception when others then
    perform pg_temp.anotar('Pelo menos uma categoria fica ligada', sqlerrm, true);
  end;

  -- 11. "Descer" troca Produtos de lugar com Serviços
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.mover_categoria(1, 1);
    select string_agg(slug, ',' order by ordem, id) into t from public.categorias where id in (1, 2);
    if t = 'servicos,produtos' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ordem ficou %', t;
  exception when others then
    perform pg_temp.anotar('Mover categoria troca com a vizinha', sqlerrm);
  end;

  -- 12. Morador não mexe nas categorias
  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.ligar_categoria(2, false);
    raise exception 'resultado:a moradora desligou uma categoria';
  exception when others then
    perform pg_temp.anotar('Morador não liga nem desliga categoria', sqlerrm, true);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
