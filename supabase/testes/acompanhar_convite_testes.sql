-- =============================================================================
-- TESTES DO ACOMPANHAMENTO DO CONVITE (migration 015)
-- Confere quem vê o quê no link /convite/CODIGO, antes e depois do "Publicar".
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 015 e do seed.sql já rodados.
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
-- Não muda nada no banco: cada teste é desfeito no final dele.
--
-- Pessoas do seed: Maria (telefone 81900000002) e Ana (81900000003).
-- =============================================================================

create temp table if not exists resultado_testes (
  n         serial,
  teste     text,
  resultado text,
  detalhe   text
);
truncate resultado_testes;

-- Vira outra pessoa (só dentro do teste atual)
create or replace function pg_temp.como(p_papel text, p_id uuid)
returns void language plpgsql as $$
begin
  execute format('set local role %I', p_papel);
  perform set_config(
    'request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', p_papel)::text end,
    true
  );
end;
$$;

-- Anota o resultado (igual ao rls_testes.sql)
create or replace function pg_temp.anotar(p_teste text, p_msg text, p_barrar_e_bom boolean default false)
returns void language plpgsql as $$
begin
  insert into resultado_testes (teste, resultado, detalhe)
  values (
    p_teste,
    case
      when p_msg = 'resultado:OK' then 'OK'
      when p_msg not like 'resultado:%' and p_barrar_e_bom then 'OK'
      else 'FALHOU'
    end,
    case when p_msg = 'resultado:OK' then '' else replace(p_msg, 'resultado:', '') end
  );
end;
$$;

-- Cria um convite para o telefone da Maria, já mandado, e devolve o código do link.
-- p_titulos: um convite (rascunho) por título, todos no mesmo link.
create or replace function pg_temp.convite_da_maria(p_titulos text[] default array['Pipoqueira elétrica seminova'])
returns text language plpgsql as $$
declare
  v_id     uuid;
  v_titulo text;
begin
  perform pg_temp.como('authenticated', '00000000-0000-4000-a000-000000000001');
  foreach v_titulo in array p_titulos loop
    insert into public.convites (grupo, nome_no_grupo, telefone, texto_original, categoria_id, titulo, preco, tipo_preco, bairro)
    values ('Grupo do bairro', 'Fulana', '81900000002', 'texto do grupo', 1, v_titulo, 165, 'valor', 'Gaibu')
    returning id into v_id;
  end loop;
  return public.convite_marcar_enviado(v_id);
end;
$$;


do $$
declare
  v_maria   uuid := '00000000-0000-4000-a000-000000000002';
  v_ana     uuid := '00000000-0000-4000-a000-000000000003';
  v_codigo  text;
  v_json    jsonb;
  v_ids     uuid[];
  t         text;
begin
  -- ===================== ANTES DE ACEITAR =====================

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('anon', null);
    v_json := public.ver_convite(v_codigo);
    if v_json ->> 'situacao' = 'aberto' and (v_json ->> 'e_seu')::boolean = false and v_json -> 'nome' = 'null'::jsonb then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:visitante viu %', v_json;
  exception when others then
    perform pg_temp.anotar('Visitante abre o convite, mas sem nome e sem "é seu"', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('authenticated', v_ana);
    v_json := public.ver_convite(v_codigo);
    if (v_json ->> 'e_seu')::boolean = false and v_json -> 'nome' = 'null'::jsonb then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:outra conta viu %', v_json;
  exception when others then
    perform pg_temp.anotar('Outra conta não vê o nome do dono', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('authenticated', v_maria);
    v_json := public.ver_convite(v_codigo);
    if (v_json ->> 'e_seu')::boolean and v_json ->> 'nome' = 'Maria' and v_json::text not like '%Fulana%' then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:a dona viu %', v_json;
  exception when others then
    perform pg_temp.anotar('A dona, depois de entrar, vê o próprio nome (e não o nome do grupo)', sqlerrm);
  end;

  -- ===================== DEPOIS DE ACEITAR =====================

  begin
    v_codigo := pg_temp.convite_da_maria(array['Pipoqueira elétrica seminova', 'Liquidificador']);
    perform pg_temp.como('authenticated', v_maria);
    v_ids := public.aceitar_convite(v_codigo, true);
    v_json := public.ver_convite(v_codigo);
    if v_json ->> 'situacao' = 'aceito'
       and (v_json ->> 'e_seu')::boolean
       and jsonb_array_length(v_json -> 'anuncios') = 2
       and v_json -> 'anuncios' -> 0 ->> 'situacao' = 'em_revisao'
       and (v_json ->> 'em_revisao')::int = 2 then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:a dona viu %', v_json;
  exception when others then
    perform pg_temp.anotar('Depois de publicar, o link mostra "em revisão" para a dona', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('authenticated', v_maria);
    perform public.aceitar_convite(v_codigo, true);
    perform pg_temp.como('anon', null);
    v_json := public.ver_convite(v_codigo);
    t := v_json::text;
    if v_json ->> 'situacao' = 'aceito'
       and jsonb_array_length(v_json -> 'anuncios') = 0
       and (v_json ->> 'em_revisao')::int = 1
       and t not like '%Pipoqueira%' and t not like '%165%' and t not like '%Maria%' then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:o visitante viu %', t;
  exception when others then
    perform pg_temp.anotar('Link compartilhado: anúncio em revisão não aparece para os outros', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria(array['Pipoqueira elétrica seminova', 'Liquidificador']);
    perform pg_temp.como('authenticated', v_maria);
    v_ids := public.aceitar_convite(v_codigo, true);
    execute 'reset role';
    perform set_config('request.jwt.claims', '', true);  -- volta a ser o sistema (como a moderação)
    update public.anuncios set status = 'ativo' where id = v_ids[1];  -- a equipe aprovou só o primeiro
    perform pg_temp.como('authenticated', v_ana);
    v_json := public.ver_convite(v_codigo);
    if jsonb_array_length(v_json -> 'anuncios') = 1
       and v_json -> 'anuncios' -> 0 ->> 'situacao' = 'publicado'
       and v_json -> 'anuncios' -> 0 ->> 'anuncio_id' = v_ids[1]::text
       and (v_json ->> 'em_revisao')::int = 1
       and (v_json ->> 'e_seu')::boolean = false then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:outra conta viu %', v_json;
  exception when others then
    perform pg_temp.anotar('Depois de aprovado, todo mundo vê o anúncio publicado', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('authenticated', v_maria);
    v_ids := public.aceitar_convite(v_codigo, true);
    execute 'reset role';
    perform set_config('request.jwt.claims', '', true);  -- volta a ser o sistema (como a moderação)
    update public.anuncios set status = 'ajuste' where id = v_ids[1];
    perform pg_temp.como('anon', null);
    v_json := public.ver_convite(v_codigo);
    if jsonb_array_length(v_json -> 'anuncios') = 0 and (v_json ->> 'em_revisao')::int = 0 then
      perform pg_temp.como('authenticated', v_maria);
      v_json := public.ver_convite(v_codigo);
      if v_json -> 'anuncios' -> 0 ->> 'situacao' = 'ajuste' then
        raise exception 'resultado:OK';
      end if;
    end if;
    raise exception 'resultado:ficou %', v_json;
  exception when others then
    perform pg_temp.anotar('Pedido de ajuste só aparece para a dona', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('authenticated', v_maria);
    v_ids := public.aceitar_convite(v_codigo, true);
    execute 'reset role';
    if exists (select 1 from public.convites where codigo = v_codigo
               and telefone is null and nome_no_grupo is null and texto_original is null and anuncio_id = v_ids[1]) then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:o convite guardou dados pessoais';
  exception when others then
    perform pg_temp.anotar('Depois do aceite, o convite guarda só o elo com o anúncio', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('authenticated', v_maria);
    v_ids := public.aceitar_convite(v_codigo, true);
    execute 'reset role';
    delete from public.anuncios where id = v_ids[1];
    perform pg_temp.como('anon', null);
    if public.ver_convite(v_codigo) is null then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:o link ainda abre sem anúncio';
  exception when others then
    perform pg_temp.anotar('Anúncio apagado: o link deixa de abrir', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('anon', null);
    perform public.recusar_convite(v_codigo);
    if public.ver_convite(v_codigo) is null then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:convite recusado ainda abre';
  exception when others then
    perform pg_temp.anotar('Convite recusado não abre', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('authenticated', v_maria);
    perform public.aceitar_convite(v_codigo, true);
    perform pg_temp.como('anon', null);
    perform public.recusar_convite(v_codigo);  -- alguém com o link tenta "Não quero" depois
    execute 'reset role';
    if exists (select 1 from public.convites where codigo = v_codigo and status = 'aceito') then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:o "Não quero" desfez um convite aceito';
  exception when others then
    perform pg_temp.anotar('"Não quero" pelo link compartilhado não desfaz o aceite', sqlerrm);
  end;

  begin
    v_codigo := pg_temp.convite_da_maria();
    perform pg_temp.como('authenticated', v_maria);
    v_ids := public.aceitar_convite(v_codigo, true);
    execute 'reset role';
    t := v_maria || '/' || gen_random_uuid() || '.webp';  -- a foto fica na pasta da Maria
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncio_fotos (anuncio_id, caminho, ordem) values (v_ids[1], t, 0);
    v_json := public.ver_convite(v_codigo);
    if v_json -> 'anuncios' -> 0 ->> 'foto' = t
       and v_json -> 'anuncios' -> 0 ->> 'categoria_slug' is not null then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:ficou %', v_json;
  exception when others then
    perform pg_temp.anotar('Depois do aceite, o link mostra a foto do anúncio', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    perform privado.primeiro_nome(v_ana);
    raise exception 'resultado:conta chamou a função do nome';
  exception when others then
    perform pg_temp.anotar('Ninguém chama a função do nome pela API', sqlerrm, true);
  end;
end;
$$;

-- Resultado final: o que aparecer como FALHOU precisa de correção.
select n as "#", resultado, teste, detalhe
from resultado_testes
order by resultado desc, n;
