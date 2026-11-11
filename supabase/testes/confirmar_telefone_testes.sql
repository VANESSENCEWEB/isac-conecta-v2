-- =============================================================================
-- TESTES DA CONFIRMAÇÃO DO TELEFONE (migration 017)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 017 e do seed.sql.
-- Não muda nada no banco: tudo roda dentro de uma transação desfeita no final.
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
-- (Funciona igual ao rls_testes.sql: cada teste "vira" uma pessoa e confere o resultado.)
-- =============================================================================

begin;

create temp table if not exists resultado_testes (n serial, teste text, resultado text, detalhe text);
truncate resultado_testes;
grant all on resultado_testes to authenticated;
grant usage on sequence resultado_testes_n_seq to authenticated;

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

-- Uma conta nova, NÃO confirmada (telefone fictício), criada só para estes testes.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-b000-000000000099', 'authenticated',
        'authenticated', '81988887777@tel.isacconecta.app', extensions.crypt('x', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"nome":"Conta nova","bairro":"Gaibu","aceitou_termos":true,"versao_termos":"1.1"}'::jsonb,
        now(), now(), '', '', '', '');

do $$
declare
  v_nova      uuid := '00000000-0000-4000-b000-000000000099';  -- telefone 81988887777, não confirmada
  v_maria     uuid := '00000000-0000-4000-a000-000000000002';  -- seed: já confirmada pelo 017
  v_moderador uuid := '00000000-0000-4000-a000-000000000001';
  v_codigo    text;
  v_ok        boolean;
  v_numero    int;
begin
  -- 1. Conta nova começa sem confirmação.
  begin
    perform pg_temp.como('authenticated', v_nova);
    if privado.telefone_confirmado() = false then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:a conta nova já veio confirmada';
  exception when others then
    perform pg_temp.anotar('Conta nova começa sem telefone confirmado', sqlerrm);
  end;

  -- 2. Regra B: conta não confirmada NÃO cria anúncio.
  begin
    perform pg_temp.como('authenticated', v_nova);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_nova, 1, 'Bicicleta aro 26', '5581988887777', 'Gaibu');
    raise exception 'resultado:criou o anúncio sem confirmar o telefone';
  exception when others then
    if sqlerrm like 'resultado:%' then
      perform pg_temp.anotar('Sem telefone confirmado, não cria anúncio', sqlerrm);
    else
      perform pg_temp.anotar('Sem telefone confirmado, não cria anúncio', 'resultado:OK');
    end if;
  end;

  -- 3. A pessoa gera um código de 6 números.
  begin
    perform pg_temp.como('authenticated', v_nova);
    v_codigo := public.gerar_codigo_telefone();
    if v_codigo ~ '^[0-9]{6}$' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o código veio como %', coalesce(v_codigo, 'null');
  exception when others then
    perform pg_temp.anotar('Gera código de 6 números', sqlerrm);
  end;

  -- Guarda o código fora do bloco (o bloco acima termina com exceção e desfaz o que fez).
  perform pg_temp.como('authenticated', v_nova);
  v_codigo := public.gerar_codigo_telefone();

  -- 4. O banco não guarda o código em texto.
  begin
    reset role;
    select count(*) into v_numero from public.codigos_telefone
     where perfil_id = v_nova and codigo_hash <> v_codigo and codigo_hash like '$2%';
    if v_numero = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o código não ficou guardado como hash';
  exception when others then
    perform pg_temp.anotar('Código guardado só como hash (bcrypt)', sqlerrm);
  end;

  -- 5. Gerar outro em menos de 1 minuto dá erro.
  begin
    perform pg_temp.como('authenticated', v_nova);
    perform public.gerar_codigo_telefone();
    raise exception 'resultado:deixou gerar outro código na hora';
  exception when others then
    if sqlerrm like '%Espere um minuto%' then
      perform pg_temp.anotar('Novo código só depois de 1 minuto', 'resultado:OK');
    else
      perform pg_temp.anotar('Novo código só depois de 1 minuto', 'resultado:' || sqlerrm);
    end if;
  end;

  -- 6. A pessoa não consegue se confirmar sozinha.
  begin
    perform pg_temp.como('authenticated', v_nova);
    perform public.confirmar_telefone('81988887777', v_codigo);
    raise exception 'resultado:a própria pessoa confirmou o telefone';
  exception when others then
    if sqlerrm like '%Só a equipe%' then
      perform pg_temp.anotar('Só a equipe confirma', 'resultado:OK');
    else
      perform pg_temp.anotar('Só a equipe confirma', 'resultado:' || sqlerrm);
    end if;
  end;

  -- 7. A conta não lê a tabela de códigos direto.
  begin
    perform pg_temp.como('authenticated', v_nova);
    select count(*) into v_numero from public.codigos_telefone;
    raise exception 'resultado:conseguiu ler a tabela de códigos (% linhas)', v_numero;
  exception when others then
    if sqlerrm like 'resultado:%' then
      perform pg_temp.anotar('Ninguém lê os códigos pela API', sqlerrm);
    else
      perform pg_temp.anotar('Ninguém lê os códigos pela API', 'resultado:OK');
    end if;
  end;

  -- 8. A equipe erra o código: devolve false e conta a tentativa.
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_ok := public.confirmar_telefone('(81) 9 8888-7777', case when v_codigo = '000000' then '111111' else '000000' end);
    if v_ok = false then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:aceitou um código errado';
  exception when others then
    perform pg_temp.anotar('Código errado não confirma', sqlerrm);
  end;

  -- 9. A equipe acerta (com o 55 que o WhatsApp mostra): confirma.
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_ok := public.confirmar_telefone('+55 81 98888-7777', v_codigo);
    perform pg_temp.como('authenticated', v_nova);
    if v_ok and privado.telefone_confirmado() then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:não confirmou (devolveu %)', v_ok;
  exception when others then
    perform pg_temp.anotar('Código certo confirma (aceita o 55 do WhatsApp)', sqlerrm);
  end;

  -- 10. Depois de confirmar, cria anúncio normalmente.
  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform public.confirmar_telefone('5581988887777', v_codigo);
    perform pg_temp.como('authenticated', v_nova);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_nova, 1, 'Bicicleta aro 26', '5581988887777', 'Gaibu');
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('Com telefone confirmado, cria anúncio', sqlerrm);
  end;

  -- 11. Quem não é da equipe não descobre se OUTRA conta está confirmada.
  begin
    perform pg_temp.como('authenticated', v_nova);
    if privado.telefone_confirmado(v_maria) is null then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:respondeu sobre a conta de outra pessoa';
  exception when others then
    perform pg_temp.anotar('Não revela a confirmação de outra conta', sqlerrm);
  end;

  -- 12. As contas do seed continuam publicando (já confirmadas pelo 017).
  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.anuncios (autor_id, categoria_id, titulo, whatsapp, bairro)
    values (v_maria, 1, 'Mesa de madeira', '5581900000002', 'Vila Social');
    raise exception 'resultado:OK';
  exception when others then
    perform pg_temp.anotar('Contas da demo continuam publicando', sqlerrm);
  end;

  -- 13. Visitante não gera código.
  begin
    perform pg_temp.como('anon', null);
    perform public.gerar_codigo_telefone();
    raise exception 'resultado:visitante gerou código';
  exception when others then
    if sqlerrm like 'resultado:%' then
      perform pg_temp.anotar('Visitante não gera código', sqlerrm);
    else
      perform pg_temp.anotar('Visitante não gera código', 'resultado:OK');
    end if;
  end;

  reset role;
end;
$$;

reset role;
select n, teste, resultado, detalhe from resultado_testes order by n;

rollback;
