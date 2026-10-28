-- =============================================================================
-- TESTES DO PAINEL DE IMPACTO (migration 014)
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run ("Run without RLS").
-- Precisa das migrations 001 a 014 e do seed.sql. Não muda nada no banco:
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
  v_p         jsonb;
  v_esperado  bigint;
  v_texto     text;
begin
  -- 1. A equipe vê o painel, e "anúncios no ar" bate com a contagem da tabela
  begin
    select count(*) into v_esperado from public.anuncios where status = 'ativo';
    perform pg_temp.como('authenticated', v_moderador);
    v_p := public.painel_de_impacto();
    if (v_p->>'anuncios_no_ar')::bigint = v_esperado and (v_p->>'meta_mensal')::int = 2000 then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:veio % no ar (esperado %)', v_p->>'anuncios_no_ar', v_esperado;
  exception when others then
    perform pg_temp.anotar('Equipe vê o painel com os números certos', sqlerrm);
  end;

  -- 2. Morador não vê o painel
  begin
    perform pg_temp.como('authenticated', v_maria);
    perform public.painel_de_impacto();
    raise exception 'resultado:a moradora viu o painel';
  exception when others then
    perform pg_temp.anotar('Morador não vê o painel', sqlerrm, true);
  end;

  -- 3. Visitante não vê o painel
  begin
    perform pg_temp.como('anon', null);
    perform public.painel_de_impacto();
    raise exception 'resultado:o visitante viu o painel';
  exception when others then
    perform pg_temp.anotar('Visitante não vê o painel', sqlerrm, true);
  end;

  -- 4. A receita conta só destaque aprovado no mês (em análise e recusado ficam de fora)
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_esperado := (public.painel_de_impacto()->>'receita_do_mes')::numeric;
    -- Grava os destaques de teste como dono do banco (pela API só as funções gravam).
    reset role;
    insert into public.destaques (anuncio_id, perfil_id, plano, valor, status, inicio, fim, aceitou_termo_destaque_em)
    values ('10000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000010', 'Mensal', 30, 'ativo', now(), now() + interval '30 days', now()),
           ('10000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000010', 'Mensal', 30, 'em_analise', null, null, now()),
           ('10000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000010', 'Semanal', 15, 'removido', null, null, now());
    perform pg_temp.como('authenticated', v_moderador);
    if (public.painel_de_impacto()->>'receita_do_mes')::numeric = v_esperado + 30 then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:a receita foi de % para %', v_esperado, public.painel_de_impacto()->>'receita_do_mes';
  exception when others then
    perform pg_temp.anotar('Receita conta só destaque aprovado', sqlerrm);
  end;

  -- 5. Só números: o painel não traz nome, telefone nem texto de ninguém
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_texto := public.painel_de_impacto()::text;
    if v_texto !~ '[0-9]{10,}' and v_texto not like '%Maria%' and v_texto not like '%Lúcia%' then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:o painel tem dado pessoal';
  exception when others then
    perform pg_temp.anotar('Painel só tem números somados (LGPD)', sqlerrm);
  end;

  -- 6. As categorias vêm todas, da que tem mais anúncios para a que tem menos
  begin
    perform pg_temp.como('authenticated', v_moderador);
    v_p := public.painel_de_impacto()->'categorias';
    if jsonb_array_length(v_p) = (select count(*) from public.categorias)
       and (v_p->0->>'anuncios')::int >= (v_p->(jsonb_array_length(v_p) - 1)->>'anuncios')::int then
      raise exception 'resultado:OK';
    end if;
    raise exception 'resultado:categorias %', v_p;
  exception when others then
    perform pg_temp.anotar('Categorias em ordem de anúncios no ar', sqlerrm);
  end;
end;
$$;

select n as "#", resultado, teste, detalhe from resultado_testes order by resultado desc, n;
