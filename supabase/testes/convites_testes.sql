-- =============================================================================
-- TESTES DOS CONVITES (migration 005)
-- Finge ser visitante, morador e moderador e confere cada regra dos convites.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 005 e do seed.sql já rodados.
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
-- Não muda nada no banco: cada teste é desfeito no final dele.
-- (Funciona igual ao rls_testes.sql: veja a explicação no começo daquele arquivo.)
--
-- Telefones usados aqui são falsos: 81900000002 é a Maria do seed;
-- 8197770xxxx são pessoas que ainda não têm conta.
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

-- Cria um convite como o moderador e devolve o id (usada dentro dos testes)
create or replace function pg_temp.novo_convite(p_telefone text, p_titulo text default 'Pipoqueira elétrica seminova')
returns uuid language plpgsql as $$
declare v_id uuid;
begin
  perform pg_temp.como('authenticated', '00000000-0000-4000-a000-000000000001');
  insert into public.convites (grupo, nome_no_grupo, telefone, texto_original, categoria_id, titulo, preco, tipo_preco, bairro)
  values ('Grupo do bairro', 'Fulana', p_telefone, 'pipoqueira seminova 165', 1, p_titulo, 165, 'valor', 'Gaibu')
  returning id into v_id;
  return v_id;
end;
$$;


do $$
declare
  v_moderador uuid := '00000000-0000-4000-a000-000000000001';
  v_maria     uuid := '00000000-0000-4000-a000-000000000002';  -- telefone 81900000002
  v_ana       uuid := '00000000-0000-4000-a000-000000000003';
  v_id        uuid;
  v_id2       uuid;
  v_codigo    text;
  v_json      jsonb;
  v_ids       uuid[];
  n           integer;
  t           text;
begin
  -- ===================== QUEM LÊ E QUEM CRIA =====================

  begin
    v_id := pg_temp.novo_convite('81977700001');
    perform pg_temp.como('anon', null);
    select (select count(*) from public.convites) + (select count(*) from public.historico_contato) into n;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:visitante leu % linhas', n;
  exception when others then
    perform pg_temp.anotar('Visitante não lê convites nem o histórico', sqlerrm, true);
  end;

  begin
    v_id := pg_temp.novo_convite('81977700001');
    perform pg_temp.como('authenticated', v_maria);
    select count(*) into n from public.convites;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:morador leu % convites', n;
  exception when others then
    perform pg_temp.anotar('Morador não lê a tabela de convites', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    insert into public.convites (categoria_id, titulo) values (1, 'Teste morador');
    raise exception 'resultado:morador criou convite';
  exception when others then
    perform pg_temp.anotar('Morador não cria convite', sqlerrm, true);
  end;

  begin
    perform pg_temp.como('authenticated', v_moderador);
    insert into public.convites (categoria_id, titulo, telefone, status, codigo, anuncio_id)
    values (1, 'Bicicleta aro 26', '+55 (81) 97770-0002', 'aceito', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', null)
    returning id into v_id;
    select status || ' ' || telefone || ' ' || (codigo <> 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa') || ' ' || (criado_por = v_moderador)
      into t from public.convites where id = v_id;
    if t = 'rascunho 81977700002 true true' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:convite nasceu como "%"', t;
  exception when others then
    perform pg_temp.anotar('Moderador importa: nasce rascunho, telefone limpo, código novo', sqlerrm);
  end;

  begin
    v_id := pg_temp.novo_convite('81977700001');
    update public.convites set status = 'convidado' where id = v_id;
    raise exception 'resultado:moderador mudou o status direto';
  exception when others then
    perform pg_temp.anotar('Status só muda pelas funções (não por update direto)', sqlerrm, true);
  end;

  begin
    v_id := pg_temp.novo_convite('81977700001');
    update public.convites set titulo = 'Pipoqueira com 4 potes' where id = v_id;
    select titulo into t from public.convites where id = v_id;
    if t = 'Pipoqueira com 4 potes' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:título ficou "%"', t;
  exception when others then
    perform pg_temp.anotar('Moderador corrige o rascunho', sqlerrm);
  end;

  -- ===================== CONVIDAR =====================

  begin
    v_id := pg_temp.novo_convite('81977700001');
    perform pg_temp.como('authenticated', v_maria);
    perform public.convite_marcar_enviado(v_id);
    raise exception 'resultado:morador mandou convite';
  exception when others then
    perform pg_temp.anotar('Morador não manda convite', sqlerrm, true);
  end;

  begin
    v_id := pg_temp.novo_convite('81977700001');
    v_codigo := public.convite_marcar_enviado(v_id);
    execute 'reset role';
    select count(*) into n from public.historico_contato
    where telefone_hash = encode(extensions.digest('81977700001', 'sha256'), 'hex') and convidado_em is not null;
    select status into t from public.convites where id = v_id;
    if n = 1 and t = 'convidado' and v_codigo ~ '^[0-9a-f]{32}$'
       and not exists (select 1 from public.historico_contato where telefone_hash like '%81977700001%') then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:histórico %, status %', n, t;
  exception when others then
    perform pg_temp.anotar('Convidar: vira "convidado" e o histórico guarda só o hash', sqlerrm);
  end;

  begin
    v_id := pg_temp.novo_convite('81977700001');
    perform public.convite_marcar_enviado(v_id);
    perform public.convite_marcar_enviado(v_id);
    raise exception 'resultado:mandou o mesmo convite duas vezes';
  exception when others then
    perform pg_temp.anotar('Não manda o mesmo convite duas vezes', sqlerrm, true);
  end;

  begin
    execute 'reset role';
    insert into public.historico_contato (telefone_hash, convidado_em)
    values (encode(extensions.digest('81977700001', 'sha256'), 'hex'), now() - interval '20 days');
    v_id := pg_temp.novo_convite('81977700001');
    select bloqueio into t from public.convites where id = v_id;
    perform public.convite_marcar_enviado(v_id);
    raise exception 'resultado:convidou de novo (bloqueio = %)', t;
  exception when others then
    perform pg_temp.anotar('Quem já foi convidado antes não recebe outro convite', sqlerrm, true);
  end;

  begin
    v_id  := pg_temp.novo_convite('81977700001', 'Pipoqueira elétrica');
    v_id2 := pg_temp.novo_convite('81977700001', 'Bicicleta aro 26');
    v_codigo := public.convite_marcar_enviado(v_id);
    -- um anúncio importado DEPOIS do convite entra no mesmo convite
    v_id := pg_temp.novo_convite('81977700001', 'Sofá de 3 lugares');
    perform pg_temp.como('anon', null);
    v_json := public.ver_convite(v_codigo);
    if jsonb_array_length(v_json -> 'anuncios') = 3 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o convite mostrou % anúncios', jsonb_array_length(v_json -> 'anuncios');
  exception when others then
    perform pg_temp.anotar('Um convite só por pessoa, com todos os anúncios dela', sqlerrm);
  end;

  -- ===================== ABRIR O LINK =====================

  begin
    v_id := pg_temp.novo_convite('81977700001');
    v_codigo := public.convite_marcar_enviado(v_id);
    perform pg_temp.como('anon', null);
    v_json := public.ver_convite(v_codigo);
    t := v_json::text;
    if v_json ->> 'telefone_final' = '••••0001'
       and t not like '%81977700001%' and t not like '%Fulana%' and t not like '%pipoqueira seminova 165%'
       and v_json -> 'anuncios' -> 0 ->> 'titulo' = 'Pipoqueira elétrica seminova' then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:o link mostrou %', t;
  exception when others then
    perform pg_temp.anotar('Link mostra o anúncio sem nome, telefone e texto original', sqlerrm);
  end;

  begin
    v_id := pg_temp.novo_convite('81977700001');  -- ainda é rascunho (não foi mandado)
    select codigo into v_codigo from public.convites where id = v_id;
    perform pg_temp.como('anon', null);
    if public.ver_convite(v_codigo) is null
       and public.ver_convite('00000000000000000000000000000000') is null
       and public.ver_convite('x'' or 1=1 --') is null then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:link que não vale mostrou o convite';
  exception when others then
    perform pg_temp.anotar('Link de rascunho, inventado ou estranho não mostra nada', sqlerrm);
  end;

  -- ===================== ACEITAR =====================

  begin
    v_id := pg_temp.novo_convite('81900000002');  -- telefone da Maria
    v_codigo := public.convite_marcar_enviado(v_id);
    perform pg_temp.como('anon', null);
    perform public.aceitar_convite(v_codigo, true);
    raise exception 'resultado:visitante aceitou';
  exception when others then
    perform pg_temp.anotar('Visitante não aceita convite (precisa entrar)', sqlerrm, true);
  end;

  begin
    v_id := pg_temp.novo_convite('81900000002');
    v_codigo := public.convite_marcar_enviado(v_id);
    perform pg_temp.como('authenticated', v_ana);
    perform public.aceitar_convite(v_codigo, true);
    raise exception 'resultado:outra pessoa aceitou o convite da Maria';
  exception when others then
    perform pg_temp.anotar('Só o dono do telefone aceita', sqlerrm, true);
  end;

  begin
    v_id := pg_temp.novo_convite('81900000002');
    v_codigo := public.convite_marcar_enviado(v_id);
    perform pg_temp.como('authenticated', v_maria);
    perform public.aceitar_convite(v_codigo, false);
    raise exception 'resultado:aceitou sem confirmar a responsabilidade';
  exception when others then
    perform pg_temp.anotar('Aceitar exige o aceite de responsabilidade', sqlerrm, true);
  end;

  begin
    v_id := pg_temp.novo_convite('81900000002');
    v_codigo := public.convite_marcar_enviado(v_id);
    perform pg_temp.como('authenticated', v_maria);
    v_ids := public.aceitar_convite(v_codigo, true);
    execute 'reset role';
    select a.status || ' ' || a.whatsapp || ' ' || a.origem || ' ' || (a.autor_id = v_maria) || ' '
           || (select texto_original from public.anuncio_texto_original where anuncio_id = a.id)
      into t from public.anuncios a where a.id = v_ids[1];
    if t = 'pendente 5581900000002 importado true pipoqueira seminova 165'
       and exists (select 1 from public.convites where id = v_id and status = 'aceito' and anuncio_id = v_ids[1]
                   and telefone is null and nome_no_grupo is null and texto_original is null) then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:anúncio ficou "%"', t;
  exception when others then
    perform pg_temp.anotar('Dono aceita: vira anúncio pendente dele e o convite apaga os dados', sqlerrm);
  end;

  begin
    v_id := pg_temp.novo_convite('81900000002');
    v_codigo := public.convite_marcar_enviado(v_id);
    perform pg_temp.como('authenticated', v_maria);
    perform public.aceitar_convite(v_codigo, true);
    perform public.aceitar_convite(v_codigo, true);
    raise exception 'resultado:aceitou duas vezes';
  exception when others then
    perform pg_temp.anotar('Convite aceito não pode ser aceito de novo', sqlerrm, true);
  end;

  begin
    execute 'reset role';
    update public.perfis_privados set suspenso_ate = now() + interval '1 day' where id = v_maria;
    v_id := pg_temp.novo_convite('81900000002');
    v_codigo := public.convite_marcar_enviado(v_id);
    perform pg_temp.como('authenticated', v_maria);
    perform public.aceitar_convite(v_codigo, true);
    raise exception 'resultado:conta suspensa publicou pelo convite';
  exception when others then
    perform pg_temp.anotar('Conta suspensa não publica pelo convite (RN10)', sqlerrm, true);
  end;

  -- ===================== NÃO QUERO / SAIR =====================

  begin
    v_id := pg_temp.novo_convite('81977700003');
    v_codigo := public.convite_marcar_enviado(v_id);
    perform pg_temp.como('anon', null);
    perform public.recusar_convite(v_codigo);
    execute 'reset role';
    select count(*) into n from public.historico_contato
    where telefone_hash = encode(extensions.digest('81977700003', 'sha256'), 'hex') and pediu_sair_em is not null;
    select status || ' ' || coalesce(telefone, '-') || ' ' || coalesce(texto_original, '-') into t
    from public.convites where id = v_id;
    if n = 1 and t = 'recusado - -' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:histórico %, convite "%"', n, t;
  exception when others then
    perform pg_temp.anotar('"Não quero": apaga os dados e entra na lista de não contatar', sqlerrm);
  end;

  begin
    execute 'reset role';
    insert into public.historico_contato (telefone_hash, pediu_sair_em)
    values (encode(extensions.digest('81977700004', 'sha256'), 'hex'), now());
    perform pg_temp.como('authenticated', v_moderador);
    insert into public.convites (categoria_id, titulo, telefone) values (1, 'Fogão 4 bocas', '81977700004');
    select count(*) into n from public.convites where titulo = 'Fogão 4 bocas';
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:quem pediu SAIR entrou na fila';
  exception when others then
    perform pg_temp.anotar('Quem pediu SAIR nem entra na fila', sqlerrm);
  end;

  begin
    v_id := pg_temp.novo_convite('81977700005');
    perform public.registrar_nao_contatar('+55 81 97770-0005');
    select status || ' ' || coalesce(telefone, '-') into t from public.convites where id = v_id;
    if t = 'recusado -' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:convite ficou "%"', t;
  exception when others then
    perform pg_temp.anotar('Moderador registra SAIR e o convite em aberto é recusado', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.registrar_nao_contatar('81977700006');
    raise exception 'resultado:morador mexeu na lista de SAIR';
  exception when others then
    perform pg_temp.anotar('Morador não mexe na lista de SAIR', sqlerrm, true);
  end;

  -- ===================== PRAZO DE 7 DIAS =====================

  begin
    v_id := pg_temp.novo_convite('81977700007');
    v_codigo := public.convite_marcar_enviado(v_id);
    execute 'reset role';
    update public.convites set expira_em = now() - interval '1 minute' where id = v_id;
    perform pg_temp.como('anon', null);
    if public.ver_convite(v_codigo) is not null then
      raise exception 'resultado:link vencido ainda abre';
    end if;
    execute 'reset role';
    perform privado.limpar_convites_vencidos();
    if not exists (select 1 from public.convites where id = v_id) then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o convite vencido não foi apagado';
  exception when others then
    perform pg_temp.anotar('Convite vencido não abre e é apagado', sqlerrm);
  end;

  begin
    perform pg_temp.como('authenticated', v_moderador);
    perform privado.limpar_convites_vencidos();
    raise exception 'resultado:usuário chamou a limpeza';
  exception when others then
    perform pg_temp.anotar('Ninguém chama a limpeza pela API', sqlerrm, true);
  end;
end;
$$;

-- Resultado final: o que aparecer como FALHOU precisa de correção.
select n as "#", resultado, teste, detalhe
from resultado_testes
order by resultado desc, n;
