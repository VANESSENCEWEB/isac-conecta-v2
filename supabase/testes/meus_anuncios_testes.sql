-- =============================================================================
-- TESTES DE MEUS ANÚNCIOS (Etapa 8)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 008 e do seed.sql. Não muda nada no banco:
-- cada bloco desfaz o que fez.
-- Confere as regras que já estão no banco (002, 003 e 004) do jeito que a tela usa.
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
  v_pendente  uuid := '10000000-0000-4000-a000-000000000011';  -- da Maria, pendente
  v_ativo     uuid := '10000000-0000-4000-a000-000000000001';  -- da Maria, ativo
  t           text;
  m           text;
  n           integer;
begin
  -- 1. Pediram ajuste → a Maria edita → volta para pendente, e o pedido continua guardado
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.moderar_anuncio(v_pendente, 'ajuste', 'Falta informação', 'Diga se entrega.');
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set descricao = 'Fogão 4 bocas. Entrego na Vila Social.' where id = v_pendente;
    select status, motivo_moderacao into t, m from public.anuncios where id = v_pendente;
    if t = 'pendente' and m = 'Falta informação' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:status % · motivo %', t, m;
  exception when others then
    perform pg_temp.anotar('Ajuste → editar → volta para a análise', sqlerrm);
  end;

  -- 2. Editar um anúncio no ar tira ele da vitrine até aprovar de novo
  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set titulo = 'Fogão 4 bocas seminovo (com botijão)' where id = v_ativo;
    select status into t from public.anuncios where id = v_ativo;
    if t = 'pendente' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ficou %', t;
  exception when others then
    perform pg_temp.anotar('Editar anúncio ativo volta para pendente', sqlerrm);
  end;

  -- 3. Encerrar
  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set status = 'encerrado' where id = v_ativo;
    select status into t from public.anuncios where id = v_ativo;
    if t = 'encerrado' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ficou %', t;
  exception when others then
    perform pg_temp.anotar('A dona encerra o próprio anúncio', sqlerrm);
  end;

  -- 4. A dona não aprova sozinha (não muda para ativo)
  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set status = 'ativo' where id = v_pendente;
    select status into t from public.anuncios where id = v_pendente;
    if t = 'pendente' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:a dona deixou como %', t;
  exception when others then
    perform pg_temp.anotar('A dona não aprova o próprio anúncio', sqlerrm, true);
  end;

  -- 5. A dona não apaga o motivo da moderação
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.moderar_anuncio(v_pendente, 'ajuste', 'Falta informação', 'Diga se entrega.');
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set motivo_moderacao = null where id = v_pendente;
    raise exception 'resultado:apagou o motivo';
  exception when others then
    perform pg_temp.anotar('A dona não apaga o retorno da moderação', sqlerrm, true);
  end;

  -- 6. Recusado não volta a ser editado
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.moderar_anuncio(v_pendente, 'recusar', 'Anúncio repetido', 'Já existe um igual no ar.');
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set titulo = 'Tentando de novo' where id = v_pendente;
    raise exception 'resultado:editou um recusado';
  exception when others then
    perform pg_temp.anotar('Recusado não volta a ser editado', sqlerrm, true);
  end;

  -- 7. Outra pessoa não mexe nem apaga o anúncio da Maria
  begin
    perform pg_temp.como('authenticated', v_ana);
    update public.anuncios set titulo = 'Hackeado' where id = v_pendente;
    delete from public.anuncios where id = v_pendente;
    perform pg_temp.como('authenticated', v_maria);
    select count(*) into n from public.anuncios where id = v_pendente and titulo <> 'Hackeado';
    if n = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:a Ana mudou ou apagou o anúncio da Maria';
  exception when others then
    perform pg_temp.anotar('Outra pessoa não edita nem exclui', sqlerrm);
  end;

  -- 8. A dona exclui o próprio anúncio
  begin
    perform pg_temp.como('authenticated', v_maria);
    delete from public.anuncios where id = v_pendente;
    perform pg_temp.como('authenticated', v_moderador);
    select count(*) into n from public.anuncios where id = v_pendente;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:continuou no banco';
  exception when others then
    perform pg_temp.anotar('A dona exclui o próprio anúncio', sqlerrm);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
