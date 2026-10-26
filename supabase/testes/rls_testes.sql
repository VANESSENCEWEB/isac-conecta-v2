-- =============================================================================
-- TESTES DE SEGURANÇA (RLS e gatilhos)
-- Finge ser visitante, morador e moderador e tenta burlar cada regra.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das 3 migrations e do seed.sql já rodados.
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
-- Não muda nada no banco: cada teste é desfeito no final dele.
--
-- Como funciona cada teste:
--   1. "como('anon', null)"            → vira visitante
--      "como('authenticated', id)"     → vira a pessoa com esse id, logada
--   2. faz a tentativa (ler, criar, mudar...)
--   3. dispara um erro de propósito com o resultado, para DESFAZER o que fez
--   4. o "exception" pega esse erro, volta a ser administrador e anota o resultado
-- =============================================================================

-- Tabela temporária com os resultados (some quando a sessão acaba)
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

-- Anota o resultado de um teste.
-- p_msg é a mensagem do erro que encerrou o teste:
--   'resultado:OK'     → o teste conferiu e deu certo
--   'resultado:...'    → o teste conferiu e deu errado (o detalhe vem junto)
--   outra mensagem     → o banco BARROU a ação (bom, quando p_barrar_e_bom = true)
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

do $$
declare
  -- ids do seed
  v_moderador uuid := '00000000-0000-4000-a000-000000000001';
  v_maria     uuid := '00000000-0000-4000-a000-000000000002';
  v_ana       uuid := '00000000-0000-4000-a000-000000000003';
  v_fogao_ativo     uuid := '10000000-0000-4000-a000-000000000001';  -- da Maria
  v_fogao_pendente  uuid := '10000000-0000-4000-a000-000000000011';  -- da Maria
  v_iphone_pendente uuid := '10000000-0000-4000-a000-000000000012';  -- de outra pessoa
  v_apto_ana        uuid := '10000000-0000-4000-a000-000000000005';
  n integer;
  t text;
  v_id uuid;
begin
  -- ===================== VISITANTE =====================

  begin
    perform pg_temp.como('anon', null);
    select count(*) into n from public.anuncios where status <> 'ativo';
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:visitante viu % anúncios que não estão ativos', n;
  exception when others then
    perform pg_temp.anotar('Visitante só vê anúncios ativos', sqlerrm);
  end;

  begin
    perform pg_temp.como('anon', null);
    select count(*) into n from public.anuncios;
    if n > 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:a vitrine ficou vazia para o visitante';
  exception when others then
    perform pg_temp.anotar('Visitante vê a vitrine (há anúncios ativos)', sqlerrm);
  end;

  begin
    perform pg_temp.como('anon', null);
    select (select count(*) from public.perfis_privados)
         + (select count(*) from public.anuncio_texto_original)
         + (select count(*) from public.anuncio_alerta_ia)
         + (select count(*) from public.denuncias)
         + (select count(*) from public.moderacao_log)
         + (select count(*) from public.destaques)
      into n;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:visitante leu % linhas privadas', n;
  exception when others then
    perform pg_temp.anotar('Visitante não lê telefone, texto original, alerta, denúncias, histórico e destaques', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('anon', null);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_maria, 1, 'Teste visitante', '5581999999999', 'Gaibu');
    raise exception 'resultado:visitante conseguiu criar um anúncio';
  exception when others then
    perform pg_temp.anotar('Visitante não cria anúncio', sqlerrm, true);
  end;

  -- ===================== MORADOR (Maria) =====================

  begin
    perform pg_temp.como('authenticated', v_maria);
    select count(*) into n from public.anuncios where id in (v_fogao_pendente, v_iphone_pendente);
    if n = 1 and exists (select 1 from public.anuncios where id = v_fogao_pendente) then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:viu % dos 2 pendentes (deveria ver só o dela)', n;
  exception when others then
    perform pg_temp.anotar('Morador vê o próprio pendente e não vê o pendente dos outros', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set status = 'ativo' where id = v_fogao_pendente;
    select status into t from public.anuncios where id = v_fogao_pendente;
    if t = 'pendente' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:morador mudou o próprio status para %', t;
  exception when others then
    perform pg_temp.anotar('Morador não aprova o próprio anúncio', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set titulo = 'Invadido' where id = v_apto_ana;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:morador editou o anúncio de outra pessoa';
  exception when others then
    perform pg_temp.anotar('Morador não edita anúncio de outra pessoa', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    delete from public.anuncios where id = v_apto_ana;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:morador apagou o anúncio de outra pessoa';
  exception when others then
    perform pg_temp.anotar('Morador não apaga anúncio de outra pessoa', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro, status)
    values (v_maria, 1, 'Mesa de madeira', '5581999001001', 'Vila Social', 'ativo')
    returning status into t;
    -- O gatilho troca para "pendente" em vez de barrar: o anúncio vai para a fila.
    if t = 'pendente' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:morador criou anúncio já como %', t;
  exception when others then
    perform pg_temp.anotar('Morador tenta criar já "ativo" e o anúncio nasce "pendente"', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_maria, 1, 'Mesa de madeira', '5581999001001', 'Vila Social')
    returning status into t;
    if t = 'pendente' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:anúncio novo nasceu como %', t;
  exception when others then
    perform pg_temp.anotar('Morador cria anúncio e ele nasce "pendente" (RN01)', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_ana, 1, 'Em nome da Ana', '5581999001001', 'Vila Social');
    raise exception 'resultado:morador publicou em nome de outra pessoa';
  exception when others then
    perform pg_temp.anotar('Morador não publica em nome de outra pessoa', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set preco = 230 where id = v_fogao_ativo;
    select status into t from public.anuncios where id = v_fogao_ativo;
    if t = 'pendente' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:depois de editar, o anúncio ficou %', t;
  exception when others then
    perform pg_temp.anotar('Editar anúncio ativo devolve para a moderação (RN01)', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set status = 'encerrado' where id = v_fogao_ativo;
    select status into t from public.anuncios where id = v_fogao_ativo;
    if t = 'encerrado' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:não conseguiu encerrar (ficou %)', t;
  exception when others then
    perform pg_temp.anotar('Morador encerra o próprio anúncio', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.anuncios set destaque_ate = now() + interval '30 days' where id = v_fogao_ativo;
    raise exception 'resultado:morador se deu destaque de graça';
  exception when others then
    perform pg_temp.anotar('Morador não se dá destaque sem pagar', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.perfis_privados set papel = 'moderador' where id = v_maria;
    execute 'reset role';
    select papel into t from public.perfis_privados where id = v_maria;
    if t = 'morador' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:morador virou %', t;
  exception when others then
    perform pg_temp.anotar('Morador não vira moderador', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.perfis set verificado = true where id = v_maria;
    raise exception 'resultado:morador se deu o selo de verificado';
  exception when others then
    perform pg_temp.anotar('Morador não se dá o selo "Verificado"', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    update public.perfis set nome = 'Maria do Fogão' where id = v_maria;
    get diagnostics n = row_count;
    if n = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:não conseguiu trocar o próprio nome';
  exception when others then
    perform pg_temp.anotar('Morador troca o próprio nome', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    select count(*) into n from public.perfis_privados;
    if n = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:viu % perfis privados (deveria ver só o dela)', n;
  exception when others then
    perform pg_temp.anotar('Morador só lê o próprio telefone e papel', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    select (select count(*) from public.anuncio_alerta_ia)
         + (select count(*) from public.anuncio_texto_original where anuncio_id = v_iphone_pendente)
      into n;
    if n = 0 and exists (select 1 from public.anuncio_texto_original where anuncio_id = v_fogao_ativo) then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:leu % linhas que não devia (ou não leu o próprio texto)', n;
  exception when others then
    perform pg_temp.anotar('Morador lê o próprio texto original, mas não o dos outros nem o alerta da IA', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncio_alerta_ia (anuncio_id, alerta) values (v_apto_ana, 'falso alerta');
    raise exception 'resultado:morador gravou um alerta da IA';
  exception when others then
    perform pg_temp.anotar('Morador não grava alerta da IA', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.destaques (anuncio_id, perfil_id, plano, valor, aceitou_termo_destaque_em)
    values (v_apto_ana, v_maria, 'Semanal', 15, now());
    raise exception 'resultado:morador contratou destaque para anúncio de outra pessoa';
  exception when others then
    perform pg_temp.anotar('Morador não contrata destaque para anúncio dos outros', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.pedidos_selo (perfil_id, nome_comercio, status) values (v_maria, 'Loja da Maria', 'aprovado');
    raise exception 'resultado:morador aprovou o próprio selo';
  exception when others then
    perform pg_temp.anotar('Morador não aprova o próprio pedido de selo', sqlerrm, true);
  end;

  begin
    execute 'reset role';
    insert into public.favoritos (perfil_id, anuncio_id) values (v_ana, v_fogao_ativo);
    perform pg_temp.como('authenticated', v_maria);
    select count(*) into n from public.favoritos where perfil_id = v_ana;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:viu os favoritos da Ana';
  exception when others then
    perform pg_temp.anotar('Morador não vê os favoritos dos outros', sqlerrm);
  end;

  begin
    execute 'reset role';
    update public.perfis_privados set suspenso_ate = now() + interval '7 days' where id = v_maria;
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_maria, 1, 'Publicando suspensa', '5581999001001', 'Vila Social');
    raise exception 'resultado:usuário suspenso publicou';
  exception when others then
    perform pg_temp.anotar('Usuário suspenso não publica (RN10)', sqlerrm, true);
  end;

  -- ===================== MODERADOR =====================

  begin
    perform pg_temp.como('authenticated', v_moderador);
    select count(*) into n from public.anuncios where status = 'pendente';
    if n = 3 and exists (select 1 from public.anuncio_alerta_ia where anuncio_id = v_iphone_pendente) then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:viu % pendentes (esperado 3) ou não viu o alerta', n;
  exception when others then
    perform pg_temp.anotar('Moderação vê a fila e o alerta da IA', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_moderador);
    update public.anuncios set status = 'ativo' where id = v_fogao_pendente;
    insert into public.moderacao_log (anuncio_id, moderador_id, acao) values (v_fogao_pendente, v_moderador, 'aprovar');
    select status into t from public.anuncios where id = v_fogao_pendente;
    if t = 'ativo' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:depois de aprovar, ficou %', t;
  exception when others then
    perform pg_temp.anotar('Moderação aprova anúncio e registra no histórico', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_moderador);
    delete from public.moderacao_log;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:apagou % linhas do histórico', n;
  exception when others then
    perform pg_temp.anotar('Ninguém apaga o histórico da moderação', sqlerrm, true);
  end;

  -- ===================== REGRAS AUTOMÁTICAS =====================

  begin
    execute 'reset role';
    -- Desde a migration 010, contam só denúncias de contas diferentes (visitante não derruba sozinho).
    insert into public.denuncias (anuncio_id, perfil_id, motivo)
    select v_apto_ana, p, 'Teste RN09'
    from unnest(array[
      '00000000-0000-4000-a000-000000000002',
      '00000000-0000-4000-a000-000000000004',
      '00000000-0000-4000-a000-000000000005'
    ]::uuid[]) as p;
    select status into t from public.anuncios where id = v_apto_ana;
    if t = 'pendente' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:depois de 3 denúncias, ficou %', t;
  exception when others then
    perform pg_temp.anotar('3 denúncias tiram o anúncio do ar (RN09)', sqlerrm);
  end;

  begin
    execute 'reset role';
    insert into auth.users (id, email, raw_user_meta_data)
    values (gen_random_uuid(), '81988887777@tel.isacconecta.app', '{"nome":"Sem aceite"}');
    raise exception 'resultado:cadastro sem aceitar os Termos passou';
  exception when others then
    perform pg_temp.anotar('Cadastro sem aceitar os Termos é recusado (RN11)', sqlerrm, true);
  end;

  begin
    execute 'reset role';
    v_id := gen_random_uuid();
    insert into auth.users (id, email, raw_user_meta_data)
    values (v_id, '81988886666@tel.isacconecta.app',
            '{"nome":"Esperto","aceitou_termos":true,"papel":"moderador","telefone":"81911112222"}');
    select papel || ' ' || telefone into t from public.perfis_privados where id = v_id;
    if t = 'morador 81988886666' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:cadastro virou "%"', t;
  exception when others then
    perform pg_temp.anotar('Cadastro ignora papel e telefone mandados pelo front', sqlerrm);
  end;

  begin
    execute 'reset role';
    insert into auth.users (id, email, raw_user_meta_data)
    values (gen_random_uuid(), 'alguem@gmail.com', '{"nome":"Fora","aceitou_termos":true}');
    raise exception 'resultado:cadastro com e-mail comum passou';
  exception when others then
    perform pg_temp.anotar('Cadastro só aceita o e-mail técnico do telefone', sqlerrm, true);
  end;
end;
$$;

-- Resultado final: o que aparecer como FALHOU precisa de correção.
select n as "#", resultado, teste, detalhe
from resultado_testes
order by resultado desc, n;
