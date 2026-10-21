-- =============================================================================
-- TESTES DO WHATSAPP DA CONTA (migration 006)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 006 e do seed.sql. Não muda nada no banco.
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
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

create or replace function pg_temp.anotar(p_teste text, p_msg text)
returns void language plpgsql as $$
begin
  insert into resultado_testes (teste, resultado, detalhe)
  values (p_teste, case when p_msg = 'resultado:OK' then 'OK' else 'FALHOU' end,
          case when p_msg = 'resultado:OK' then '' else replace(p_msg, 'resultado:', '') end);
end;
$$;

do $$
declare
  v_moderador uuid := '00000000-0000-4000-a000-000000000001';
  v_maria     uuid := '00000000-0000-4000-a000-000000000002';  -- moradora, telefone 81900000002
  v_comercio  uuid := '00000000-0000-4000-a000-000000000010';  -- comércio verificado do seed
  v_id        uuid;
  t           text;
begin
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_maria, 1, 'Fogão 4 bocas', '5581999990000', 'Vila Social')
    returning id into v_id;
    select whatsapp into t from public.anuncios where id = v_id;
    if t = '5581900000002' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o anúncio ficou com o WhatsApp %', t;
  exception when others then
    perform pg_temp.anotar('Morador cria: o WhatsApp vira o da conta', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set whatsapp = '5581999990000'
    where id = '10000000-0000-4000-a000-000000000011';  -- pendente da Maria no seed
    select whatsapp into t from public.anuncios where id = '10000000-0000-4000-a000-000000000011';
    if t = '5581900000002' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:depois de editar, o WhatsApp ficou %', t;
  exception when others then
    perform pg_temp.anotar('Morador edita: não troca para o número de outra pessoa', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_comercio);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_comercio, 2, 'Conserto de geladeira', '5581988887777', 'Gaibu')
    returning id into v_id;
    select whatsapp into t from public.anuncios where id = v_id;
    if t = '5581988887777' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o comércio ficou com %', t;
  exception when others then
    perform pg_temp.anotar('Comércio verificado pode usar o número da loja', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_moderador);
    update public.anuncios set whatsapp = '5581977776666'
    where id = '10000000-0000-4000-a000-000000000011';
    select whatsapp into t from public.anuncios where id = '10000000-0000-4000-a000-000000000011';
    if t = '5581977776666' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:a moderação não conseguiu corrigir (ficou %)', t;
  exception when others then
    perform pg_temp.anotar('Moderação pode corrigir o WhatsApp', sqlerrm);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
