-- =============================================================================
-- TESTES DA ÁREA DO COMÉRCIO (migration 012)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run ("Run without RLS").
-- Precisa das migrations 001 a 012 e do seed.sql. Não muda nada no banco:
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
  v_maria     uuid := '00000000-0000-4000-a000-000000000002';  -- moradora, dona do fogão
  v_lucia     uuid := '00000000-0000-4000-a000-000000000004';  -- moradora
  v_loja      uuid := '00000000-0000-4000-a000-000000000010';  -- comércio verificado
  v_fogao     uuid := '10000000-0000-4000-a000-000000000001';
  v_conserto  uuid := '10000000-0000-4000-a000-000000000002';  -- anúncio da loja, no ar
  v_r         jsonb;
  v_r2        jsonb;
  v_id        uuid;
  v_fim1      timestamptz;
  v_fim2      timestamptz;
  v_ate       timestamptz;
  t           text;
  n           integer;
begin
  -- 1. Comércio contrata o Mensal: o preço vem do banco (R$ 30) e nasce em análise
  begin
    perform pg_temp.como('authenticated', v_loja);
    v_r := public.contratar_destaque(v_conserto, 'Mensal', true);
    select status into t from public.destaques where id = (v_r->>'id')::uuid;
    if (v_r->>'valor')::numeric = 30 and t = 'em_analise' and v_r->>'codigo' like 'TESTE-%' then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:veio % com status %', v_r, t;
  exception when others then
    perform pg_temp.anotar('Comércio contrata o Mensal por R$ 30, em análise', sqlerrm);
  end;

  -- 2. Morador não contrata destaque
  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.contratar_destaque(v_fogao, 'Semanal', true);
    raise exception 'resultado:a moradora contratou destaque';
  exception when others then
    perform pg_temp.anotar('Morador não contrata destaque', sqlerrm, true);
  end;

  -- 3. Sem aceitar o Termo, não contrata
  begin
    perform pg_temp.como('authenticated', v_loja);
    perform public.contratar_destaque(v_conserto, 'Semanal', false);
    raise exception 'resultado:contratou sem aceitar';
  exception when others then
    perform pg_temp.anotar('Sem aceite do Termo não contrata', sqlerrm, true);
  end;

  -- 4. Plano inventado não existe
  begin
    perform pg_temp.como('authenticated', v_loja);
    perform public.contratar_destaque(v_conserto, 'Grátis para sempre', true);
    raise exception 'resultado:aceitou plano inventado';
  exception when others then
    perform pg_temp.anotar('Plano fora da lista é barrado', sqlerrm, true);
  end;

  -- 5. Não contrata para anúncio de outra pessoa
  begin
    perform pg_temp.como('authenticated', v_loja);
    perform public.contratar_destaque(v_fogao, 'Semanal', true);
    raise exception 'resultado:contratou para anúncio dos outros';
  exception when others then
    perform pg_temp.anotar('Não contrata para anúncio dos outros', sqlerrm, true);
  end;

  -- 6. Gravar direto pela API (com valor R$ 0) é barrado
  begin
    perform pg_temp.como('authenticated', v_loja);
    insert into public.destaques (anuncio_id, perfil_id, plano, valor, aceitou_termo_destaque_em)
    values (v_conserto, v_loja, 'Mensal', 0, now());
    raise exception 'resultado:gravou destaque de R$ 0 direto';
  exception when others then
    perform pg_temp.anotar('Destaque direto pela API (R$ 0) é barrado', sqlerrm, true);
  end;

  -- 7. A equipe aprova: o anúncio entra em destaque por 30 dias
  begin
    perform pg_temp.como('authenticated', v_loja);
    v_r := public.contratar_destaque(v_conserto, 'Mensal', true);
    perform pg_temp.como('authenticated', v_moderador);
    perform public.decidir_destaque((v_r->>'id')::uuid, 'aprovar');
    select destaque_ate into v_ate from public.anuncios where id = v_conserto;
    if v_ate between now() + interval '29 days' and now() + interval '31 days' then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:destaque até %', v_ate;
  exception when others then
    perform pg_temp.anotar('Aprovado, o anúncio fica 30 dias em destaque', sqlerrm);
  end;

  -- 8. Renovar: o novo começa quando o atual acaba
  begin
    perform pg_temp.como('authenticated', v_loja);
    v_r := public.contratar_destaque(v_conserto, 'Semanal', true);
    perform pg_temp.como('authenticated', v_moderador);
    perform public.decidir_destaque((v_r->>'id')::uuid, 'aprovar');
    select fim into v_fim1 from public.destaques where id = (v_r->>'id')::uuid;
    perform pg_temp.como('authenticated', v_loja);
    v_r2 := public.contratar_destaque(v_conserto, 'Semanal', true);
    perform pg_temp.como('authenticated', v_moderador);
    perform public.decidir_destaque((v_r2->>'id')::uuid, 'aprovar');
    select fim into v_fim2 from public.destaques where id = (v_r2->>'id')::uuid;
    select destaque_ate into v_ate from public.anuncios where id = v_conserto;
    if v_fim2 = v_fim1 + interval '7 days' and v_ate = v_fim2 then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:fim1 %, fim2 %, vitrine %', v_fim1, v_fim2, v_ate;
  exception when others then
    perform pg_temp.anotar('Renovação começa quando o atual acaba', sqlerrm);
  end;

  -- 9. Retirar na hora (RN06): sai do destaque e o comércio lê o motivo
  begin
    perform pg_temp.como('authenticated', v_loja);
    v_r := public.contratar_destaque(v_conserto, 'Semanal', true);
    perform pg_temp.como('authenticated', v_moderador);
    perform public.decidir_destaque((v_r->>'id')::uuid, 'aprovar');
    perform public.decidir_destaque((v_r->>'id')::uuid, 'retirar', 'Denúncia confirmada pela equipe.');
    select destaque_ate into v_ate from public.anuncios where id = v_conserto;
    perform pg_temp.como('authenticated', v_loja);
    select motivo into t from public.destaques where id = (v_r->>'id')::uuid;
    if v_ate is null and t like 'Denúncia%' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:vitrine % e motivo %', v_ate, t;
  exception when others then
    perform pg_temp.anotar('Retirar tira do destaque na hora, com motivo', sqlerrm);
  end;

  -- 10. Recusar sem motivo é barrado
  begin
    perform pg_temp.como('authenticated', v_loja);
    v_r := public.contratar_destaque(v_conserto, 'Semanal', true);
    perform pg_temp.como('authenticated', v_moderador);
    perform public.decidir_destaque((v_r->>'id')::uuid, 'recusar', '');
    raise exception 'resultado:recusou sem motivo';
  exception when others then
    perform pg_temp.anotar('Recusar destaque pede motivo', sqlerrm, true);
  end;

  -- 11. O comércio não aprova o próprio destaque
  begin
    perform pg_temp.como('authenticated', v_loja);
    v_r := public.contratar_destaque(v_conserto, 'Semanal', true);
    perform public.decidir_destaque((v_r->>'id')::uuid, 'aprovar');
    raise exception 'resultado:o comércio se aprovou';
  exception when others then
    perform pg_temp.anotar('Comércio não aprova o próprio destaque', sqlerrm, true);
  end;

  -- 12. Moradora pede o selo; um segundo pedido em análise é barrado
  begin
    perform pg_temp.como('authenticated', v_lucia);
    perform public.pedir_selo('Bolos da Lúcia', 'Rua das Flores, 10, Gaibu', '@bolos.da.lucia');
    perform public.pedir_selo('Bolos da Lúcia', 'Rua das Flores, 10, Gaibu', '@bolos.da.lucia');
    raise exception 'resultado:pediu duas vezes';
  exception when others then
    perform pg_temp.anotar('Só um pedido de selo em análise por vez', sqlerrm, true);
  end;

  -- 13. Selo aprovado: a conta vira comércio e ganha o "Verificado"
  begin
    perform pg_temp.como('authenticated', v_lucia);
    v_id := public.pedir_selo('Bolos da Lúcia', 'Rua das Flores, 10, Gaibu', '@bolos.da.lucia');
    perform pg_temp.como('authenticated', v_moderador);
    perform public.decidir_selo(v_id, true);
    select pp.papel || '/' || p.verificado into t
    from public.perfis p join public.perfis_privados pp on pp.id = p.id where p.id = v_lucia;
    if t = 'comercio/true' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ficou %', t;
  exception when others then
    perform pg_temp.anotar('Selo aprovado vira comércio verificado', sqlerrm);
  end;

  -- 14. Selo recusado: a pessoa lê o motivo
  begin
    perform pg_temp.como('authenticated', v_lucia);
    v_id := public.pedir_selo('Bolos da Lúcia', 'Rua das Flores, 10, Gaibu');
    perform pg_temp.como('authenticated', v_moderador);
    perform public.decidir_selo(v_id, false, 'Não achamos o endereço. Mande o Instagram.');
    perform pg_temp.como('authenticated', v_lucia);
    select status || ': ' || motivo into t from public.pedidos_selo where id = v_id;
    if t like 'recusado: Não achamos%' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ficou %', t;
  exception when others then
    perform pg_temp.anotar('Selo recusado mostra o motivo', sqlerrm);
  end;

  -- 15. Instagram com link ou símbolo estranho é barrado
  begin
    perform pg_temp.como('authenticated', v_lucia);
    perform public.pedir_selo('Bolos da Lúcia', 'Rua das Flores, 10, Gaibu', 'https://site-falso.com');
    raise exception 'resultado:aceitou link no Instagram';
  exception when others then
    perform pg_temp.anotar('Instagram só aceita o @ da conta', sqlerrm, true);
  end;

  -- 16. Quem já é verificado não pede de novo
  begin
    perform pg_temp.como('authenticated', v_loja);
    perform public.pedir_selo('Refrigeração Gaibu', 'Gaibu, Cabo de Santo Agostinho');
    raise exception 'resultado:o verificado pediu de novo';
  exception when others then
    perform pg_temp.anotar('Quem já é verificado não pede o selo de novo', sqlerrm, true);
  end;

  -- 17. Morador não decide selo
  begin
    perform pg_temp.como('authenticated', v_lucia);
    v_id := public.pedir_selo('Bolos da Lúcia', 'Rua das Flores, 10, Gaibu');
    perform public.decidir_selo(v_id, true);
    raise exception 'resultado:a moradora aprovou o próprio selo';
  exception when others then
    perform pg_temp.anotar('Morador não aprova o próprio selo', sqlerrm, true);
  end;

  -- 18. Visitante não vê destaques nem pedidos de selo
  begin
    perform pg_temp.como('anon', null);
    select (select count(*) from public.destaques) + (select count(*) from public.pedidos_selo) into n;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:o visitante viu % linhas', n;
  exception when others then
    perform pg_temp.anotar('Visitante não vê destaques nem pedidos de selo', sqlerrm);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
