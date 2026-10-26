-- =============================================================================
-- TESTES DA MODERAÇÃO (migration 008)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 009 e do seed.sql.
-- Não muda nada no banco: cada teste desfaz o que fez (o "raise exception" no fim
-- de cada bloco desfaz as gravações daquele bloco).
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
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

-- Anota o resultado. Quando a mensagem é "resultado:OK", passou.
-- Quando p_barrar_e_bom é true, qualquer erro do banco (que não seja "resultado:")
-- quer dizer que a regra barrou como devia, e isso também é OK.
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
  v_pendente  uuid := '10000000-0000-4000-a000-000000000013';  -- Cesta de café (pendente, da Lúcia)
  v_ativo     uuid := '10000000-0000-4000-a000-000000000001';  -- Fogão (ativo)
  t           text;
  m           text;
  n           integer;
begin
  -- 1. Aprovar: vira ativo, sem motivo, e entra no histórico
  --    (a Cesta é um produto, então ganha uma foto antes: D19, migration 009)
  begin
    insert into public.anuncio_fotos (anuncio_id, caminho, ordem) values (v_pendente, '/fotos/feira.jpg', 0);
    perform pg_temp.como('authenticated', v_moderador);
    t := public.moderar_anuncio(v_pendente, 'aprovar');
    select status, coalesce(motivo_moderacao, '') into t, m from public.anuncios where id = v_pendente;
    select count(*) into n from public.moderacao_log
      where anuncio_id = v_pendente and acao = 'aprovar' and moderador_id = v_moderador;
    if t = 'ativo' and m = '' and n = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:status % · motivo "%" · histórico %', t, m, n;
  exception when others then
    perform pg_temp.anotar('Aprovar: vira ativo e fica no histórico', sqlerrm);
  end;

  -- 2. Pedir ajuste: guarda motivo e mensagem para o anunciante
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.moderar_anuncio(v_pendente, 'ajuste', 'Falta informação', 'Coloque o bairro onde você entrega.');
    select status, mensagem_moderacao into t, m from public.anuncios where id = v_pendente;
    if t = 'ajuste' and m = 'Coloque o bairro onde você entrega.' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:status % · mensagem %', t, m;
  exception when others then
    perform pg_temp.anotar('Pedir ajuste: guarda motivo e mensagem', sqlerrm);
  end;

  -- 3. Recusar sem mensagem: o banco não deixa (RF33)
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.moderar_anuncio(v_pendente, 'recusar', 'Item proibido', '   ');
    raise exception 'resultado:recusou sem mensagem';
  exception when others then
    perform pg_temp.anotar('Recusar sem mensagem é barrado', sqlerrm, true);
  end;

  -- 4. Morador não modera, nem o próprio anúncio
  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.moderar_anuncio('10000000-0000-4000-a000-000000000011', 'aprovar');
    raise exception 'resultado:a moradora aprovou o próprio anúncio';
  exception when others then
    perform pg_temp.anotar('Morador não aprova (nem o próprio anúncio)', sqlerrm, true);
  end;

  -- 5. Visitante nem consegue chamar a função
  begin
    perform pg_temp.como('anon', null);
    perform public.moderar_anuncio(v_pendente, 'aprovar');
    raise exception 'resultado:o visitante aprovou';
  exception when others then
    perform pg_temp.anotar('Visitante não chama a moderação', sqlerrm, true);
  end;

  -- 6. Só pendente: um anúncio já ativo não é decidido de novo
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.moderar_anuncio(v_ativo, 'recusar', 'Possível golpe', 'Teste');
    raise exception 'resultado:recusou um anúncio que já estava ativo';
  exception when others then
    perform pg_temp.anotar('Só anúncio pendente pode ser decidido', sqlerrm, true);
  end;

  -- 7. Ação inventada é barrada
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.moderar_anuncio(v_pendente, 'destacar');
    raise exception 'resultado:aceitou a ação "destacar"';
  exception when others then
    perform pg_temp.anotar('Ação inválida é barrada', sqlerrm, true);
  end;

  -- 8. Morador não escreve no histórico direto (sem passar pela função)
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.moderacao_log (anuncio_id, moderador_id, acao) values (v_pendente, v_maria, 'aprovar');
    raise exception 'resultado:a moradora escreveu no histórico';
  exception when others then
    perform pg_temp.anotar('Morador não escreve no histórico', sqlerrm, true);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
