-- =============================================================================
-- TESTES DO CÓDIGO DE RECUPERAÇÃO DA SENHA (migration 018)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 018 e do seed.sql.
-- Não muda nada no banco: tudo roda dentro de uma transação desfeita no final.
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
-- (Funciona igual ao rls_testes.sql: cada teste "vira" uma pessoa e confere o resultado.)
-- =============================================================================

begin;

create temp table if not exists resultado_testes (n serial, teste text, resultado text, detalhe text);
truncate resultado_testes;
grant all on resultado_testes to anon, authenticated, service_role;
grant usage on sequence resultado_testes_n_seq to anon, authenticated, service_role;

-- "Vira" uma pessoa: muda o papel do banco e quem está logado (o "sub" do token).
create or replace function pg_temp.como(p_papel text, p_id uuid)
returns void language plpgsql as $$
begin
  execute format('set local role %I', p_papel);
  perform set_config('request.jwt.claims',
    case when p_id is null then '' else json_build_object('sub', p_id, 'role', p_papel)::text end, true);
end;
$$;

-- Anota o resultado. Cada teste termina com raise 'resultado:OK' ou 'resultado:<o que deu errado>'.
create or replace function pg_temp.anotar(p_teste text, p_msg text)
returns void language plpgsql as $$
begin
  insert into resultado_testes (teste, resultado, detalhe)
  values (p_teste, case when p_msg = 'resultado:OK' then 'OK' else 'FALHOU' end,
          case when p_msg = 'resultado:OK' then '' else replace(p_msg, 'resultado:', '') end);
end;
$$;

-- Duas contas novas (telefones fictícios), criadas só para estes testes.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-b000-000000000098', 'authenticated',
        'authenticated', '81988886666@tel.isacconecta.app', extensions.crypt('x', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"nome":"Dona do código","bairro":"Gaibu","aceitou_termos":true,"versao_termos":"1.1"}'::jsonb,
        now(), now(), '', '', '', '');


insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-b000-000000000099', 'authenticated',
        'authenticated', '81988887777@tel.isacconecta.app', extensions.crypt('x', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"nome":"Outra conta","bairro":"Gaibu","aceitou_termos":true,"versao_termos":"1.1"}'::jsonb,
        now(), now(), '', '', '', '');


do $$
declare
  v_dona    uuid := '00000000-0000-4000-b000-000000000098';  -- telefone 81988886666
  v_outra   uuid := '00000000-0000-4000-b000-000000000099';  -- telefone 81988887777
  v_codigo  text;
  v_novo    text;
  v_id      uuid;
  v_numero  int;
  i         int;
begin
  -- 1. A pessoa gera o código: 3 grupos de 4, só letras e números sem ambiguidade.
  begin
    perform pg_temp.como('authenticated', v_dona);
    v_codigo := public.gerar_codigo_recuperacao();
    if v_codigo ~ '^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o código veio como %', coalesce(v_codigo, 'null');
  exception when others then
    perform pg_temp.anotar('Gera código de 12 caracteres (XXXX-XXXX-XXXX)', sqlerrm);
  end;

  -- Guarda o código fora do bloco (o bloco acima termina com exceção e desfaz o que fez).
  perform pg_temp.como('authenticated', v_dona);
  v_codigo := public.gerar_codigo_recuperacao();

  -- 2. O banco não guarda o código em texto.
  begin
    reset role;
    select count(*) into v_numero from public.codigos_recuperacao
     where perfil_id = v_dona
       and codigo_hash <> v_codigo
       and codigo_hash <> replace(v_codigo, '-', '')
       and codigo_hash like '$2%';
    if v_numero = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o código não ficou guardado como hash';
  exception when others then
    perform pg_temp.anotar('Código guardado só como hash (bcrypt)', sqlerrm);
  end;

  -- 3. "Tem código?" vale para quem tem e não para quem não tem.
  begin
    perform pg_temp.como('authenticated', v_dona);
    if not public.tem_codigo_recuperacao() then raise exception 'resultado:a dona deveria ter código'; end if;
    perform pg_temp.como('authenticated', v_outra);
    if public.tem_codigo_recuperacao() then raise exception 'resultado:a outra conta ainda não gerou'; end if;
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('tem_codigo_recuperacao diz sim só para quem gerou', sqlerrm);
  end;

  -- 4. Gerar outro em menos de 1 minuto dá erro.
  begin
    perform pg_temp.como('authenticated', v_dona);
    perform public.gerar_codigo_recuperacao();
    raise exception 'resultado:deixou gerar outro código na hora';
  exception when others then
    if sqlerrm like '%Espere um minuto%' then
      perform pg_temp.anotar('Novo código só depois de 1 minuto', 'resultado:OK');
    else
      perform pg_temp.anotar('Novo código só depois de 1 minuto', 'resultado:' || sqlerrm);
    end if;
  end;

  -- 5. Visitante não gera código.
  begin
    perform pg_temp.como('anon', null);
    perform public.gerar_codigo_recuperacao();
    raise exception 'resultado:visitante gerou código';
  exception when others then
    if sqlerrm like 'resultado:%' then
      perform pg_temp.anotar('Visitante não gera código', sqlerrm);
    else
      perform pg_temp.anotar('Visitante não gera código', 'resultado:OK');
    end if;
  end;

  -- 6. A conta logada não lê a tabela de códigos direto.
  begin
    perform pg_temp.como('authenticated', v_dona);
    select count(*) into v_numero from public.codigos_recuperacao;
    raise exception 'resultado:conseguiu ler a tabela de códigos (% linhas)', v_numero;
  exception when others then
    if sqlerrm like 'resultado:%' then
      perform pg_temp.anotar('Ninguém lê os códigos pela API', sqlerrm);
    else
      perform pg_temp.anotar('Ninguém lê os códigos pela API', 'resultado:OK');
    end if;
  end;

  -- 7. Conta logada e visitante NÃO chamam "conferir" (só a Edge Function).
  begin
    perform pg_temp.como('authenticated', v_dona);
    perform public.conferir_codigo_recuperacao('81988886666', v_codigo);
    raise exception 'resultado:a conta logada conseguiu conferir o código';
  exception when others then
    if sqlerrm like 'resultado:%' then
      perform pg_temp.anotar('Só a Edge Function confere o código', sqlerrm);
    else
      perform pg_temp.anotar('Só a Edge Function confere o código', 'resultado:OK');
    end if;
  end;

  -- 8. Conta logada não troca o código de outra conta (renovar é só da Edge Function).
  begin
    perform pg_temp.como('authenticated', v_outra);
    perform public.renovar_codigo_recuperacao(v_dona);
    raise exception 'resultado:a conta logada conseguiu renovar o código de outra';
  exception when others then
    if sqlerrm like 'resultado:%' then
      perform pg_temp.anotar('Só a Edge Function renova o código', sqlerrm);
    else
      perform pg_temp.anotar('Só a Edge Function renova o código', 'resultado:OK');
    end if;
  end;

  -- 9. A Edge Function (service_role) acerta o código, com hífen, minúsculas e o 55.
  begin
    perform pg_temp.como('service_role', null);
    v_id := public.conferir_codigo_recuperacao('+55 (81) 98888-6666', lower(v_codigo));
    if v_id = v_dona then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:devolveu % em vez da conta certa', coalesce(v_id::text, 'null');
  exception when others then
    perform pg_temp.anotar('Código certo devolve a conta (aceita hífen, minúscula e 55)', sqlerrm);
  end;

  -- 10. Também aceita o código sem hífen e com espaços.
  begin
    perform pg_temp.como('service_role', null);
    v_id := public.conferir_codigo_recuperacao('81988886666', replace(v_codigo, '-', ' '));
    if v_id = v_dona then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:não aceitou o código com espaços';
  exception when others then
    perform pg_temp.anotar('Aceita o código digitado com espaços', sqlerrm);
  end;

  -- 11. Código errado devolve null (sem dizer o motivo).
  begin
    perform pg_temp.como('service_role', null);
    v_id := public.conferir_codigo_recuperacao('81988886666', 'AAAA-AAAA-AAAA');
    if v_id is null then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:aceitou um código errado';
  exception when others then
    perform pg_temp.anotar('Código errado não passa', sqlerrm);
  end;

  -- 12. O código de uma conta não vale para a outra conta.
  begin
    perform pg_temp.como('authenticated', v_outra);
    v_novo := public.gerar_codigo_recuperacao();
    perform pg_temp.como('service_role', null);
    v_id := public.conferir_codigo_recuperacao('81988886666', v_novo);
    if v_id is null then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o código de outra conta abriu esta conta';
  exception when others then
    perform pg_temp.anotar('Código de outra conta não serve', sqlerrm);
  end;

  -- 13. Telefone que não existe devolve null, igual ao código errado (não revela contas).
  begin
    perform pg_temp.como('service_role', null);
    v_id := public.conferir_codigo_recuperacao('81900001234', v_codigo);
    if v_id is null then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:respondeu para um telefone que não existe';
  exception when others then
    perform pg_temp.anotar('Telefone inexistente responde igual a código errado', sqlerrm);
  end;

  -- 14. Código curto ou vazio nunca passa.
  begin
    perform pg_temp.como('service_role', null);
    if public.conferir_codigo_recuperacao('81988886666', '') is null
       and public.conferir_codigo_recuperacao('81988886666', null) is null
       and public.conferir_codigo_recuperacao('81988886666', 'K7QM') is null then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:aceitou código vazio ou curto';
  exception when others then
    perform pg_temp.anotar('Código vazio ou curto não passa', sqlerrm);
  end;

  -- Os testes 11 a 14 terminaram em exceção e desfizeram o que contaram. Daqui em
  -- diante os erros são contados de verdade (fora de bloco com exceção).
  perform pg_temp.como('service_role', null);
  for i in 1..5 loop
    perform public.conferir_codigo_recuperacao('81988886666', 'AAAA-AAAA-AAAA');
  end loop;

  -- 15. Depois de 5 erros seguidos, a conta fica bloqueada (até com o código certo).
  begin
    perform pg_temp.como('service_role', null);
    perform public.conferir_codigo_recuperacao('81988886666', v_codigo);
    raise exception 'resultado:conferiu mesmo com a conta bloqueada';
  exception when others then
    if sqlerrm like '%Muitas tentativas%' then
      perform pg_temp.anotar('5 erros seguidos bloqueiam a conta', 'resultado:OK');
    else
      perform pg_temp.anotar('5 erros seguidos bloqueiam a conta', 'resultado:' || sqlerrm);
    end if;
  end;

  -- 16. Passados os 30 minutos, o código certo volta a funcionar.
  begin
    reset role;
    update public.codigos_recuperacao set bloqueado_ate = now() - interval '1 second' where perfil_id = v_dona;
    perform pg_temp.como('service_role', null);
    v_id := public.conferir_codigo_recuperacao('81988886666', v_codigo);
    if v_id = v_dona then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:continuou bloqueada depois do prazo';
  exception when others then
    perform pg_temp.anotar('Passado o prazo, o código certo volta a valer', sqlerrm);
  end;

  -- Daqui em diante: renovar (fora de bloco, para guardar o código novo).
  reset role;
  update public.codigos_recuperacao set bloqueado_ate = null, tentativas = 0 where perfil_id = v_dona;
  perform pg_temp.como('service_role', null);
  v_novo := public.renovar_codigo_recuperacao(v_dona);

  -- 17. Renovar devolve um código novo, no formato certo e diferente do antigo.
  begin
    if v_novo ~ '^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$' and v_novo <> v_codigo then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:o código novo veio como %', v_novo;
  exception when others then
    perform pg_temp.anotar('Renovar devolve um código novo', sqlerrm);
  end;

  -- 18. O código antigo deixa de valer; o novo vale.
  begin
    perform pg_temp.como('service_role', null);
    if public.conferir_codigo_recuperacao('81988886666', v_codigo) is not null then
      raise exception 'resultado:o código antigo ainda vale';
    end if;
    if public.conferir_codigo_recuperacao('81988886666', v_novo) is distinct from v_dona then
      raise exception 'resultado:o código novo não vale';
    end if;
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('Código usado deixa de valer e o novo vale', sqlerrm);
  end;

  -- 19. Renovar uma conta que não existe dá erro.
  begin
    perform pg_temp.como('service_role', null);
    perform public.renovar_codigo_recuperacao('00000000-0000-4000-b000-0000000000ff');
    raise exception 'resultado:renovou uma conta que não existe';
  exception when others then
    if sqlerrm like '%Conta não encontrada%' then
      perform pg_temp.anotar('Renovar conta inexistente dá erro', 'resultado:OK');
    else
      perform pg_temp.anotar('Renovar conta inexistente dá erro', 'resultado:' || sqlerrm);
    end if;
  end;

  -- 20. Os códigos sorteados usam só o alfabeto sem ambiguidade (200 sorteios).
  begin
    reset role;
    select count(*) into v_numero
      from generate_series(1, 200) g
     where privado.sortear_codigo_recuperacao() !~ '^[A-HJ-NP-Z2-9]{12}$';
    if v_numero = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:% códigos fora do formato', v_numero;
  exception when others then
    perform pg_temp.anotar('Sorteio usa só o alfabeto sem 0, O, 1 e I', sqlerrm);
  end;

  reset role;
end;
$$;

reset role;
select n, teste, resultado, detalhe from resultado_testes order by n;

rollback;
