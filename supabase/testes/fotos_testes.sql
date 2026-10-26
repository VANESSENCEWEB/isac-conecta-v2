-- =============================================================================
-- TESTES DAS FOTOS (migration 009)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Se aparecer a pergunta sobre RLS, escolha "Run without RLS": a tabela de
-- resultados é temporária e some sozinha.
-- Precisa das migrations 001 a 009 e do seed.sql. Não muda nada no banco.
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
  v_ativo     uuid := '10000000-0000-4000-a000-000000000001';  -- fogão da Maria, no ar
  v_cesta     uuid := '10000000-0000-4000-a000-000000000013';  -- produto pendente, sem foto
  v_arquivo   text := '00000000-0000-4000-a000-000000000002/aaaaaaaa-0000-4000-a000-000000000001.webp';
  t           text;
begin
  -- 1. O bucket existe, é público e tem limite de 1 MB, só WebP e JPEG
  begin
    if exists (select 1 from storage.buckets where id = 'anuncios' and public
               and file_size_limit = 1048576 and allowed_mime_types = array['image/webp', 'image/jpeg']) then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:o bucket não está com os limites certos';
  exception when others then
    perform pg_temp.anotar('Bucket "anuncios" com limite de tamanho e tipo', sqlerrm);
  end;

  -- 2. A Maria envia uma foto na própria pasta do Storage
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into storage.objects (bucket_id, name, owner) values ('anuncios', v_arquivo, v_maria);
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('Envia foto na própria pasta', sqlerrm);
  end;

  -- 3. A Ana não envia na pasta da Maria
  begin
    perform pg_temp.como('authenticated', v_ana);
    insert into storage.objects (bucket_id, name, owner) values ('anuncios', v_arquivo, v_ana);
    raise exception 'resultado:a Ana enviou na pasta da Maria';
  exception when others then
    perform pg_temp.anotar('Não envia foto na pasta de outra pessoa', sqlerrm, true);
  end;

  -- 4. Foto de outro site não entra no anúncio
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncio_fotos (anuncio_id, caminho, ordem)
    values (v_ativo, 'https://site-estranho.com/foto.jpg', 1);
    raise exception 'resultado:aceitou foto de outro site';
  exception when others then
    perform pg_temp.anotar('Foto de outro site é barrada', sqlerrm, true);
  end;

  -- 5. A Maria não usa a pasta da Ana no anúncio dela
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncio_fotos (anuncio_id, caminho, ordem)
    values (v_ativo, '00000000-0000-4000-a000-000000000003/aaaaaaaa-0000-4000-a000-000000000009.webp', 1);
    raise exception 'resultado:usou a foto da pasta da Ana';
  exception when others then
    perform pg_temp.anotar('Não usa foto da pasta de outra pessoa', sqlerrm, true);
  end;

  -- 6. Foto nova num anúncio no ar: entra, e o anúncio volta para a análise
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncio_fotos (anuncio_id, caminho, ordem) values (v_ativo, v_arquivo, 1);
    select status into t from public.anuncios where id = v_ativo;
    if t = 'pendente' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o anúncio ficou %', t;
  exception when others then
    perform pg_temp.anotar('Foto nova no anúncio no ar volta para a análise', sqlerrm);
  end;

  -- 7. D19: produto sem foto não é aprovado
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.moderar_anuncio(v_cesta, 'aprovar');
    raise exception 'resultado:aprovou produto sem foto';
  exception when others then
    perform pg_temp.anotar('Produto sem foto não é aprovado (D19)', sqlerrm, true);
  end;

  -- 8. Com foto, o mesmo produto é aprovado
  begin
    insert into public.anuncio_fotos (anuncio_id, caminho, ordem) values (v_cesta, '/fotos/feira.jpg', 0);
    perform pg_temp.como('authenticated', v_moderador);
    t := public.moderar_anuncio(v_cesta, 'aprovar');
    if t = 'ativo' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ficou %', t;
  exception when others then
    perform pg_temp.anotar('Com foto, o produto é aprovado', sqlerrm);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
