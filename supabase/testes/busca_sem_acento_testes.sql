-- =============================================================================
-- TESTES DA BUSCA SEM ACENTO (migration 019)
-- Confere que "fogao" acha "Fogão", que a coluna se atualiza sozinha e que a
-- busca NÃO mostra anúncio que não está no ar.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run.
-- Precisa das migrations 001 a 019 e do seed.sql já rodados.
-- Resultado: uma tabela com cada teste e "OK" ou "FALHOU".
-- Não muda nada no banco: cada teste é desfeito no final dele.
--
-- Pessoa do seed: Maria (id ...0002).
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

-- Cria um anúncio (como dono do banco, sem passar pelas regras do morador).
-- Recebe título, descrição e status. Devolve o id.
create or replace function pg_temp.criar_anuncio(p_titulo text, p_descricao text, p_status text)
returns uuid language plpgsql as $$
declare
  v_id uuid;
begin
  execute 'reset role';
  insert into public.anuncios (autor_id, categoria_id, titulo, descricao, whatsapp, bairro, status)
  values ('00000000-0000-4000-a000-000000000002', 1, p_titulo, p_descricao, '5581999999999', 'Gaibu', p_status)
  returning id into v_id;
  return v_id;
end;
$$;


do $$
declare
  v_id  uuid;
  v_txt text;
  n     integer;
begin
  -- ===================== A FUNÇÃO =====================

  begin
    v_txt := privado.sem_acento('Fogão Côncavo ÇÁ Ñandú');
    if v_txt = 'fogao concavo ca nandu' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:ficou "%"', v_txt;
  exception when others then
    perform pg_temp.anotar('A função tira acento e deixa em minúsculas', sqlerrm);
  end;

  begin
    if privado.sem_acento(null) = '' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:texto nulo não virou vazio';
  exception when others then
    perform pg_temp.anotar('Texto nulo vira texto vazio (não quebra)', sqlerrm);
  end;

  -- ===================== A COLUNA =====================

  begin
    v_id := pg_temp.criar_anuncio('Fogão de 4 bocas', 'Ótimo estado, ação rápida', 'ativo');
    select busca_texto into v_txt from public.anuncios where id = v_id;
    if v_txt = 'fogao de 4 bocas otimo estado, acao rapida' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:coluna ficou "%"', v_txt;
  exception when others then
    perform pg_temp.anotar('A coluna junta título e descrição, sem acento', sqlerrm);
  end;

  begin
    v_id := pg_temp.criar_anuncio('Fogão de 4 bocas', 'Ótimo estado', 'ativo');
    update public.anuncios set titulo = 'Geladeira duplex' where id = v_id;
    select busca_texto into v_txt from public.anuncios where id = v_id;
    if v_txt like 'geladeira duplex%' and v_txt not like '%fogao%' then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:coluna não acompanhou a edição: "%"', v_txt;
  exception when others then
    perform pg_temp.anotar('Mudou o título? A coluna muda junto, sozinha', sqlerrm);
  end;

  -- ===================== A BUSCA (como o app faz) =====================

  begin
    v_id := pg_temp.criar_anuncio('Fogão de 4 bocas', 'Ótimo estado', 'ativo');
    perform pg_temp.como('anon', null);
    select count(*) into n from public.anuncios where busca_texto ilike '%fogao%' and id = v_id;
    if n = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:visitante digitou "fogao" e achou % anúncio(s)', n;
  exception when others then
    perform pg_temp.anotar('Visitante digita "fogao" (sem acento) e acha "Fogão"', sqlerrm);
  end;

  begin
    v_id := pg_temp.criar_anuncio('Pão caseiro', 'Feito hoje', 'ativo');
    perform pg_temp.como('anon', null);
    select count(*) into n from public.anuncios where busca_texto ilike '%pao%' and id = v_id;
    if n = 1 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:achou % anúncio(s)', n;
  exception when others then
    perform pg_temp.anotar('"pao" acha "Pão" (til também vale)', sqlerrm);
  end;

  -- ===================== SEGURANÇA =====================

  begin
    v_id := pg_temp.criar_anuncio('Fogão escondido', 'Ainda em análise', 'pendente');
    perform pg_temp.como('anon', null);
    select count(*) into n from public.anuncios where busca_texto ilike '%escondido%' and id = v_id;
    if n = 0 then raise exception 'resultado:OK'; end if;
    raise exception 'resultado:visitante achou um anúncio pendente pela busca';
  exception when others then
    perform pg_temp.anotar('A busca não mostra anúncio pendente para o visitante', sqlerrm);
  end;
end;
$$;

-- Resultado final: o que aparecer como FALHOU precisa de correção.
select n as "#", resultado, teste, detalhe
from resultado_testes
order by resultado desc, n;
