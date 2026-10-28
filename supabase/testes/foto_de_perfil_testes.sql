-- =============================================================================
-- TESTES DA FOTO DE PERFIL (migration 013)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run ("Run without RLS").
-- Precisa das migrations 001 a 013 e do seed.sql. Não muda nada no banco:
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
  v_foto_maria text := '00000000-0000-4000-a000-000000000002/aaaaaaaa-0000-4000-a000-000000000001.webp';
  v_foto_ana   text := '00000000-0000-4000-a000-000000000003/aaaaaaaa-0000-4000-a000-000000000002.webp';
  t text;
  n integer;
begin
  -- 1. A pasta "avatares" existe, é pública e aceita até 300 KB
  begin
    if exists (select 1 from storage.buckets where id = 'avatares' and public and file_size_limit = 307200) then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:a pasta avatares não está certa';
  exception when others then
    perform pg_temp.anotar('Pasta avatares pública e com limite de 300 KB', sqlerrm);
  end;

  -- 2. A pessoa envia a foto na própria pasta e põe no perfil
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into storage.objects (bucket_id, name, owner) values ('avatares', v_foto_maria, v_maria);
    update public.perfis set foto = v_foto_maria where id = v_maria;
    perform pg_temp.como('anon', null);
    select foto into t from public.perfis where id = v_maria;
    if t = v_foto_maria then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o perfil ficou com %', t;
  exception when others then
    perform pg_temp.anotar('A pessoa põe a própria foto e todos veem', sqlerrm);
  end;

  -- 3. Não envia foto na pasta de outra pessoa
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into storage.objects (bucket_id, name, owner) values ('avatares', v_foto_ana, v_maria);
    raise exception 'resultado:enviou na pasta da Ana';
  exception when others then
    perform pg_temp.anotar('Não envia foto na pasta dos outros', sqlerrm, true);
  end;

  -- 4. Não usa no perfil a foto de outra pessoa
  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.perfis set foto = v_foto_ana where id = v_maria;
    raise exception 'resultado:usou a foto da Ana';
  exception when others then
    perform pg_temp.anotar('Não usa a foto de outra pessoa', sqlerrm, true);
  end;

  -- 5. Imagem de outro site não entra
  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.perfis set foto = 'https://site-falso.com/foto.webp' where id = v_maria;
    raise exception 'resultado:aceitou link de outro site';
  exception when others then
    perform pg_temp.anotar('Foto de outro site é barrada', sqlerrm, true);
  end;

  -- 6. Ninguém troca a foto do perfil de outra pessoa
  begin
    perform pg_temp.como('authenticated', v_ana);
    update public.perfis set foto = null where id = v_maria;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:a Ana mexeu no perfil da Maria';
  exception when others then
    perform pg_temp.anotar('Ninguém mexe na foto dos outros', sqlerrm);
  end;

  -- 7. A equipe remove uma foto imprópria (o perfil e o arquivo)
  begin
    update public.perfis set foto = v_foto_maria where id = v_maria;
    insert into storage.objects (bucket_id, name, owner) values ('avatares', v_foto_maria, v_maria);
    perform pg_temp.como('authenticated', v_moderador);
    delete from storage.objects where bucket_id = 'avatares' and name = v_foto_maria;
    update public.perfis set foto = null where id = v_maria;
    perform pg_temp.como('anon', null);
    select foto into t from public.perfis where id = v_maria;
    select count(*) into n from storage.objects where bucket_id = 'avatares' and name = v_foto_maria;
    if t is null and n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:foto %, arquivos %', t, n;
  exception when others then
    perform pg_temp.anotar('Equipe remove foto imprópria', sqlerrm);
  end;

  -- 8. Morador não apaga o arquivo da foto de outra pessoa
  begin
    insert into storage.objects (bucket_id, name, owner) values ('avatares', v_foto_ana, v_ana);
    perform pg_temp.como('authenticated', v_maria);
    delete from storage.objects where bucket_id = 'avatares' and name = v_foto_ana;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:a Maria apagou a foto da Ana';
  exception when others then
    perform pg_temp.anotar('Morador não apaga a foto dos outros', sqlerrm);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
