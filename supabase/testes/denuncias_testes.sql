-- =============================================================================
-- TESTES DAS DENÚNCIAS (migration 010)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run ("Run without RLS").
-- Precisa das migrations 001 a 010 e do seed.sql. Não muda nada no banco.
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
  v_maria     uuid := '00000000-0000-4000-a000-000000000002';  -- dona do fogão
  v_ana       uuid := '00000000-0000-4000-a000-000000000003';
  v_lucia     uuid := '00000000-0000-4000-a000-000000000004';
  v_pedro     uuid := '00000000-0000-4000-a000-000000000005';
  v_fogao     uuid := '10000000-0000-4000-a000-000000000001';  -- ativo, da Maria
  v_pendente  uuid := '10000000-0000-4000-a000-000000000011';
  t           text;
  n           integer;
begin
  -- 1. Visitante denuncia (vai para a equipe)
  begin
    perform pg_temp.como('anon', null);
    perform public.denunciar_anuncio(v_fogao, 'Golpe ou fraude', 'Pediu Pix antes');
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('Visitante consegue denunciar', sqlerrm);
  end;

  -- 2. Visitante e morador não leem as denúncias (o RLS esconde tudo)
  begin
    insert into public.denuncias (anuncio_id, motivo) values (v_fogao, 'Golpe ou fraude');
    perform pg_temp.como('anon', null);
    select count(*) into n from public.denuncias;
    if n > 0 then raise exception 'resultado:o visitante leu % denúncias', n; end if;
    perform pg_temp.como('authenticated', v_maria);
    select count(*) into n from public.denuncias;
    if n > 0 then raise exception 'resultado:a dona leu % denúncias', n; end if;
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('Visitante e morador não leem as denúncias', sqlerrm);
  end;

  -- 3. Motivo fora da lista é barrado
  begin
    perform pg_temp.como('authenticated', v_ana);
    perform public.denunciar_anuncio(v_fogao, 'Não gostei');
    raise exception 'resultado:aceitou motivo inventado';
  exception when others then
    perform pg_temp.anotar('Motivo fora da lista é barrado', sqlerrm, true);
  end;

  -- 4. Ninguém denuncia o próprio anúncio
  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.denunciar_anuncio(v_fogao, 'Outro motivo');
    raise exception 'resultado:denunciou o próprio anúncio';
  exception when others then
    perform pg_temp.anotar('Não denuncia o próprio anúncio', sqlerrm, true);
  end;

  -- 5. A mesma conta não denuncia duas vezes
  begin
    perform pg_temp.como('authenticated', v_ana);
    perform public.denunciar_anuncio(v_fogao, 'Golpe ou fraude');
    perform public.denunciar_anuncio(v_fogao, 'Golpe ou fraude');
    raise exception 'resultado:denunciou duas vezes';
  exception when others then
    perform pg_temp.anotar('A mesma conta não denuncia duas vezes', sqlerrm, true);
  end;

  -- 6. Só anúncio no ar pode ser denunciado
  begin
    perform pg_temp.como('authenticated', v_ana);
    perform public.denunciar_anuncio(v_pendente, 'Golpe ou fraude');
    raise exception 'resultado:denunciou anúncio pendente';
  exception when others then
    perform pg_temp.anotar('Anúncio fora do ar não é denunciado', sqlerrm, true);
  end;

  -- 7. Visitantes sozinhos não derrubam o anúncio (RN09 conta só contas)
  begin
    perform pg_temp.como('anon', null);
    perform public.denunciar_anuncio(v_fogao, 'Golpe ou fraude');
    perform public.denunciar_anuncio(v_fogao, 'Golpe ou fraude');
    perform public.denunciar_anuncio(v_fogao, 'Golpe ou fraude');
    perform pg_temp.como('authenticated', v_moderador);
    select status into t from public.anuncios where id = v_fogao;
    if t = 'ativo' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:3 visitantes tiraram o anúncio do ar (ficou %)', t;
  exception when others then
    perform pg_temp.anotar('3 visitantes não tiram o anúncio do ar', sqlerrm);
  end;

  -- 8. 3 contas diferentes tiram do ar (RN09), e "Manter" devolve para a vitrine
  begin
    perform pg_temp.como('authenticated', v_ana);
    perform public.denunciar_anuncio(v_fogao, 'Golpe ou fraude');
    perform pg_temp.como('authenticated', v_lucia);
    perform public.denunciar_anuncio(v_fogao, 'Informação falsa ou enganosa');
    perform pg_temp.como('authenticated', v_pedro);
    perform public.denunciar_anuncio(v_fogao, 'Golpe ou fraude');
    perform pg_temp.como('authenticated', v_moderador);
    select status into t from public.anuncios where id = v_fogao;
    if t <> 'pendente' then raise exception 'resultado:depois de 3 contas, ficou %', t; end if;
    t := public.resolver_denuncias(v_fogao, 'manter');
    select count(*) into n from public.denuncias where anuncio_id = v_fogao and status = 'aberta';
    if t = 'ativo' and n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:manter deixou % e % abertas', t, n;
  exception when others then
    perform pg_temp.anotar('RN09 com 3 contas e "Manter" devolve para a vitrine', sqlerrm);
  end;

  -- 9. "Retirar" deixa recusado, com o motivo para a dona
  begin
    perform pg_temp.como('authenticated', v_ana);
    perform public.denunciar_anuncio(v_fogao, 'Item proibido');
    perform pg_temp.como('authenticated', v_moderador);
    perform public.resolver_denuncias(v_fogao, 'retirar', 'Item proibido nos Termos de uso', 'Retiramos porque o item é proibido.');
    select status into t from public.anuncios where id = v_fogao;
    if t = 'recusado' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ficou %', t;
  exception when others then
    perform pg_temp.anotar('"Retirar do ar" deixa recusado com motivo', sqlerrm);
  end;

  -- 10. Morador não resolve denúncia
  begin
    perform pg_temp.como('authenticated', v_ana);
    perform public.denunciar_anuncio(v_fogao, 'Item proibido');
    perform pg_temp.como('authenticated', v_maria);
    perform public.resolver_denuncias(v_fogao, 'manter');
    raise exception 'resultado:a dona resolveu a denúncia';
  exception when others then
    perform pg_temp.anotar('Morador não resolve denúncia', sqlerrm, true);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
