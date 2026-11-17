-- =============================================================================
-- TESTES DA SENHA PROVISÓRIA (migration 020)
-- Confere quem pode gerar, quem NÃO pode, o registro e a troca do código antigo.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run
-- (se perguntar sobre RLS, escolha "Run without RLS": a tabelinha é temporária).
-- Precisa das migrations 001 a 020 e do seed.sql já rodados.
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
-- Não muda nada no banco: cada teste é desfeito no final dele.
--
-- Pessoas do seed: Equipe ISAC (...0001, moderadora), Maria (...0002) e Ana (...0003).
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

-- Anota o resultado (igual aos outros arquivos de teste)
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
  v_equipe uuid := '00000000-0000-4000-a000-000000000001';
  v_maria  uuid := '00000000-0000-4000-a000-000000000002';
  v_ana    uuid := '00000000-0000-4000-a000-000000000003';
  v_json   jsonb;
  n        integer;
begin
  -- ===================== QUEM PODE PEDIR =====================

  begin
    perform pg_temp.como('authenticated', v_equipe);
    v_json := public.autorizar_senha_provisoria(v_maria);
    if v_json ->> 'nome' = 'Maria' and (v_json ->> 'moderador')::uuid = v_equipe then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:voltou %', v_json;
  exception when others then
    perform pg_temp.anotar('A equipe é autorizada para a conta de um morador (devolve o nome e quem pediu)', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_ana);
    perform public.autorizar_senha_provisoria(v_maria);
    raise exception 'resultado:um morador conseguiu autorização';
  exception when others then
    perform pg_temp.anotar('Morador NÃO é autorizado a gerar senha provisória', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('anon', null);
    perform public.autorizar_senha_provisoria(v_maria);
    raise exception 'resultado:visitante conseguiu autorização';
  exception when others then
    perform pg_temp.anotar('Visitante NÃO chama a autorização', sqlerrm, true);
  end;

  -- ===================== PARA QUEM NÃO PODE =====================

  begin
    perform pg_temp.como('authenticated', v_equipe);
    perform public.autorizar_senha_provisoria(v_equipe);
    raise exception 'resultado:a equipe gerou senha para si mesma';
  exception when others then
    perform pg_temp.anotar('Ninguém gera senha provisória para a própria conta', sqlerrm, true);
  end;

  begin
    execute 'reset role';
    update public.perfis_privados set papel = 'moderador' where id = v_ana;  -- Ana vira da equipe só neste teste
    perform pg_temp.como('authenticated', v_equipe);
    perform public.autorizar_senha_provisoria(v_ana);
    raise exception 'resultado:gerou senha para outra pessoa da equipe';
  exception when others then
    perform pg_temp.anotar('Não gera senha provisória para outra pessoa da equipe', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_equipe);
    perform public.autorizar_senha_provisoria('00000000-0000-4000-a000-0000000000ff');
    raise exception 'resultado:autorizou uma conta que não existe';
  exception when others then
    perform pg_temp.anotar('Conta que não existe dá "Conta não encontrada"', sqlerrm, true);
  end;

  -- ===================== AUTORIZAR NÃO GRAVA NADA =====================

  begin
    perform pg_temp.como('authenticated', v_equipe);
    perform public.autorizar_senha_provisoria(v_maria);
    execute 'reset role';
    select count(*) into n from public.senhas_provisorias_log;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:autorizar gravou % registro(s)', n;
  exception when others then
    perform pg_temp.anotar('Só autorizar não grava nada (o registro vem depois de trocar a senha)', sqlerrm);
  end;

  -- ===================== REGISTRAR (SÓ A EDGE FUNCTION) =====================

  begin
    execute 'reset role';
    perform privado.guardar_codigo_recuperacao(v_maria);  -- a Maria tinha um código
    perform pg_temp.como('service_role', null);
    perform public.registrar_senha_provisoria(v_maria, v_equipe);
    execute 'reset role';
    select count(*) into n from public.senhas_provisorias_log where perfil_id = v_maria and moderador_id = v_equipe;
    if n = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:registro com % linha(s)', n;
  exception when others then
    perform pg_temp.anotar('Registrar guarda quem gerou, para quem e quando', sqlerrm);
  end;

  begin
    execute 'reset role';
    perform privado.guardar_codigo_recuperacao(v_maria);
    perform pg_temp.como('service_role', null);
    perform public.registrar_senha_provisoria(v_maria, v_equipe);
    execute 'reset role';
    select count(*) into n from public.codigos_recuperacao where perfil_id = v_maria;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o código antigo continua valendo';
  exception when others then
    perform pg_temp.anotar('Depois da senha provisória, o código de recuperação antigo é apagado', sqlerrm);
  end;

  begin
    execute 'reset role';
    insert into public.senhas_provisorias_log (perfil_id, moderador_id) values (v_maria, v_equipe);
    perform pg_temp.como('authenticated', v_equipe);
    begin
      perform public.autorizar_senha_provisoria(v_maria);
      raise exception 'resultado:gerou duas senhas em menos de 1 minuto';
    exception when others then
      -- tem que ser o aviso do minuto, não outro erro qualquer
      if sqlerrm like '%Espere um minuto%' then
        raise exception 'resultado:OK';
      end if;
      raise exception 'resultado:erro diferente do esperado: %', sqlerrm;
    end;
  exception when others then
    perform pg_temp.anotar('Pede para esperar 1 minuto entre duas senhas da mesma conta', sqlerrm);
  end;

  -- ===================== QUEM NÃO PODE REGISTRAR NEM LER =====================

  begin
    perform pg_temp.como('authenticated', v_equipe);
    perform public.registrar_senha_provisoria(v_maria, v_equipe);
    raise exception 'resultado:a equipe chamou o registro direto pela API';
  exception when others then
    perform pg_temp.anotar('Nem a equipe chama "registrar" pela API (só a Edge Function)', sqlerrm, true);
  end;

  begin
    execute 'reset role';
    insert into public.senhas_provisorias_log (perfil_id, moderador_id) values (v_maria, v_equipe);
    perform pg_temp.como('authenticated', v_equipe);
    select count(*) into n from public.senhas_provisorias_log;
    raise exception 'resultado:a equipe leu % linha(s) do registro pela API', n;
  exception when others then
    perform pg_temp.anotar('Ninguém lê o registro direto pela API', sqlerrm, true);
  end;
end;
$$;

-- Resultado final: o que aparecer como FALHOU precisa de correção.
select n as "#", resultado, teste, detalhe
from resultado_testes
order by resultado desc, n;
