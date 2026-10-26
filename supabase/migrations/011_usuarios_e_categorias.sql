-- =============================================================================
-- 011 · USUÁRIOS E CATEGORIAS (Etapa 9c)
--
-- Para que serve:
--   1. suspender_conta / reativar_conta (RF37, RN10): a equipe suspende uma conta por
--      um prazo (ou sem prazo) com um motivo que a pessoa lê no app. Proteções:
--        • só a equipe usa; ninguém suspende a si mesmo nem outra pessoa da equipe;
--        • o motivo é obrigatório (a pessoa precisa saber por quê).
--      Quem está suspenso continua vendo a vitrine e pode encerrar os anúncios,
--      mas não publica nem edita (as regras já existem desde o 002).
--   2. Categorias (RF38): a equipe liga, desliga e muda a ordem.
--        • mover_categoria troca de lugar com a vizinha, numa vez só (sem ordem repetida);
--        • ligar_categoria não deixa desligar a última categoria ligada;
--        • anúncio novo (ou que troca de categoria) só entra em categoria ligada.
--      Categoria desligada some da vitrine junto com os anúncios dela (o RLS já esconde
--      a categoria, e a busca da vitrine junta anúncio com categoria). Ao ligar, eles voltam.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 010.
-- Testes: supabase/testes/usuarios_categorias_testes.sql
-- =============================================================================

-- O motivo que a pessoa suspensa lê no app (só ela e a equipe leem esta tabela).
alter table public.perfis_privados
  add column if not exists motivo_suspensao text
    check (motivo_suspensao is null or char_length(motivo_suspensao) between 3 and 300);


-- -----------------------------------------------------------------------------
-- 1. Suspender e reativar
-- "security invoker": roda com a permissão de quem chamou; o RLS só deixa a equipe alterar.
-- -----------------------------------------------------------------------------
create or replace function public.suspender_conta(
  p_perfil_id uuid,
  p_dias      integer,  -- 1 a 365; null = sem prazo (até a equipe reativar)
  p_motivo    text
)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_papel  text;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_ate    timestamptz;
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC pode suspender contas.' using errcode = '42501';
  end if;

  if p_perfil_id = (select auth.uid()) then
    raise exception 'Você não pode suspender a sua própria conta.';
  end if;

  if v_motivo is null or char_length(v_motivo) < 3 or char_length(v_motivo) > 300 then
    raise exception 'Escreva o motivo da suspensão (de 3 a 300 caracteres).';
  end if;

  if p_dias is not null and (p_dias < 1 or p_dias > 365) then
    raise exception 'O prazo vai de 1 a 365 dias.';
  end if;

  select papel into v_papel from public.perfis_privados where id = p_perfil_id for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_papel = 'moderador' then
    raise exception 'Não dá para suspender alguém da equipe do ISAC.';
  end if;

  -- "infinity" é uma data que nunca chega: suspensão sem prazo.
  v_ate := case when p_dias is null then 'infinity'::timestamptz else now() + make_interval(days => p_dias) end;

  update public.perfis_privados
  set suspenso_ate = v_ate, motivo_suspensao = v_motivo
  where id = p_perfil_id;

  return v_ate;
end;
$$;

revoke execute on function public.suspender_conta(uuid, integer, text) from public, anon;
grant execute on function public.suspender_conta(uuid, integer, text) to authenticated;


create or replace function public.reativar_conta(p_perfil_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC pode reativar contas.' using errcode = '42501';
  end if;

  update public.perfis_privados
  set suspenso_ate = null, motivo_suspensao = null
  where id = p_perfil_id;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  return 'ok';
end;
$$;

revoke execute on function public.reativar_conta(uuid) from public, anon;
grant execute on function public.reativar_conta(uuid) to authenticated;


-- -----------------------------------------------------------------------------
-- 2. Categorias: ligar, desligar e mudar a ordem
-- -----------------------------------------------------------------------------
create or replace function public.ligar_categoria(p_categoria_id integer, p_ativa boolean)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC pode mudar as categorias.' using errcode = '42501';
  end if;

  -- A vitrine nunca fica sem nenhuma categoria.
  if not p_ativa and not exists (
    select 1 from public.categorias where ativa and id <> p_categoria_id
  ) then
    raise exception 'Deixe pelo menos uma categoria ligada.';
  end if;

  update public.categorias set ativa = p_ativa where id = p_categoria_id;

  if not found then
    raise exception 'Categoria não encontrada.';
  end if;

  return p_ativa;
end;
$$;

revoke execute on function public.ligar_categoria(integer, boolean) from public, anon;
grant execute on function public.ligar_categoria(integer, boolean) to authenticated;


-- Troca a categoria de lugar com a vizinha de cima (-1) ou de baixo (1).
create or replace function public.mover_categoria(p_categoria_id integer, p_direcao integer)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_ordem         integer;
  v_vizinha       integer;
  v_ordem_vizinha integer;
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC pode mudar as categorias.' using errcode = '42501';
  end if;

  if p_direcao not in (-1, 1) then
    raise exception 'Use -1 (subir) ou 1 (descer).';
  end if;

  -- Trava a lista toda: duas pessoas mexendo ao mesmo tempo não embaralham a ordem.
  perform 1 from public.categorias for update;

  select ordem into v_ordem from public.categorias where id = p_categoria_id;

  if not found then
    raise exception 'Categoria não encontrada.';
  end if;

  if p_direcao = -1 then
    select id, ordem into v_vizinha, v_ordem_vizinha from public.categorias
    where (ordem, id) < (v_ordem, p_categoria_id) order by ordem desc, id desc limit 1;
  else
    select id, ordem into v_vizinha, v_ordem_vizinha from public.categorias
    where (ordem, id) > (v_ordem, p_categoria_id) order by ordem, id limit 1;
  end if;

  if v_vizinha is null then
    return 'sem-vizinha';  -- já é a primeira (ou a última): nada a fazer
  end if;

  -- Se as duas tinham a mesma ordem, a de baixo ganha +1 para a troca valer.
  if v_ordem_vizinha = v_ordem then
    v_ordem_vizinha := v_ordem + p_direcao;
  end if;

  update public.categorias set ordem = v_ordem_vizinha where id = p_categoria_id;
  update public.categorias set ordem = v_ordem where id = v_vizinha;

  return 'ok';
end;
$$;

revoke execute on function public.mover_categoria(integer, integer) from public, anon;
grant execute on function public.mover_categoria(integer, integer) to authenticated;


-- Anúncio novo, ou que troca de categoria, só entra em categoria ligada.
create or replace function privado.conferir_categoria_ligada()
returns trigger
language plpgsql
security definer  -- lê a categoria mesmo desligada (o RLS esconde do morador)
set search_path = ''
as $$
begin
  if public.eh_sistema() then
    return new;
  end if;

  if tg_op = 'UPDATE' and new.categoria_id = old.categoria_id then
    return new;
  end if;

  if not exists (select 1 from public.categorias where id = new.categoria_id and ativa) then
    raise exception 'Esta categoria está desligada no momento. Escolha outra.';
  end if;

  return new;
end;
$$;

revoke execute on function privado.conferir_categoria_ligada() from public, anon, authenticated;

drop trigger if exists anuncios_categoria_ligada on public.anuncios;
create trigger anuncios_categoria_ligada
  before insert or update of categoria_id on public.anuncios
  for each row execute function privado.conferir_categoria_ligada();
