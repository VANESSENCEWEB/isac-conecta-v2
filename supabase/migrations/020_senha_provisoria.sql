-- =============================================================================
-- 020 · SENHA PROVISÓRIA GERADA PELA EQUIPE (decisão D25, camada 2)
--
-- O problema:
--   A pessoa esqueceu a senha E perdeu o código de recuperação (camada 1, 018).
--
-- O combinado (D25):
--   • a pessoa manda um WhatsApp para o ISAC (a mensagem vem do número da conta);
--   • alguém da equipe abre Usuários, acha a conta e toca em "Gerar senha provisória";
--   • o app mostra a senha UMA vez, a equipe manda pelo WhatsApp, e a pessoa entra e troca.
--
-- Este arquivo é só o BANCO (parte 1 de 3). A Edge Function e o botão vêm depois.
-- A troca da senha em si precisa da chave service_role, que só a Edge Function tem:
--   1. a Edge Function chama autorizar_senha_provisoria COM O LOGIN de quem pediu
--      (o banco confere se é da equipe e se a conta pode receber a senha);
--   2. ela troca a senha;
--   3. ela chama registrar_senha_provisoria (só ela pode) para guardar o registro.
--
-- Proteções:
--   • só a equipe pede; ninguém gera senha para si mesmo nem para outra pessoa da equipe;
--   • fica um REGISTRO de quem gerou, para quem e quando (nada de senha, claro);
--   • depois de gerada, o código de recuperação antigo é APAGADO: quem perdeu o código
--     pode ter deixado ele na mão de outra pessoa, e ele não pode continuar valendo.
--     A pessoa gera um código novo em Perfil → Meus dados depois de entrar;
--   • 1 minuto entre uma senha provisória e outra para a mesma conta, para a equipe não
--     gerar duas por engano (a segunda deixaria a primeira, já enviada, sem valer);
--   • a tabela do registro tem RLS ligado e NENHUMA política: ninguém lê pela API.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- Ordem: depois do 018 (e do 019, se já rodou). Testes: supabase/testes/senha_provisoria_testes.sql
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. O registro das senhas provisórias (nunca guarda a senha)
-- -----------------------------------------------------------------------------
create table if not exists public.senhas_provisorias_log (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfis_privados (id) on delete cascade,  -- quem recebeu
  moderador_id  uuid references public.perfis_privados (id) on delete set null,          -- quem gerou
  criado_em     timestamptz not null default now()
);

comment on table public.senhas_provisorias_log is
  'Quem da equipe gerou senha provisória, para qual conta e quando. Nunca guarda a senha.';

create index if not exists senhas_provisorias_log_perfil_idx
  on public.senhas_provisorias_log (perfil_id, criado_em desc);

-- RLS ligado e sem política nenhuma: ninguém lê nem escreve direto pela API.
alter table public.senhas_provisorias_log enable row level security;
revoke all on public.senhas_provisorias_log from anon, authenticated;


-- -----------------------------------------------------------------------------
-- 2. A equipe pode gerar senha provisória para esta conta? (a Edge Function chama
--    com o LOGIN de quem pediu; por isso aqui dentro auth.uid() é a pessoa da equipe)
-- Recebe o id da conta que vai receber a senha.
-- Devolve { "nome": "Maria", "moderador": "<id de quem pediu>" } se pode.
-- Dá erro em português se não pode. Não grava nada.
-- -----------------------------------------------------------------------------
create or replace function public.autorizar_senha_provisoria(p_perfil uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_moderador uuid := (select auth.uid());
  v_papel     text;
  v_nome      text;
  v_ultima    timestamptz;
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC pode gerar senha provisória.' using errcode = '42501';
  end if;

  if p_perfil is null or p_perfil = v_moderador then
    raise exception 'Você não pode gerar senha provisória para a sua própria conta.';
  end if;

  select pp.papel, p.nome
    into v_papel, v_nome
  from public.perfis_privados pp
  join public.perfis p on p.id = pp.id
  where pp.id = p_perfil;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_papel = 'moderador' then
    raise exception 'Não dá para gerar senha provisória para alguém da equipe do ISAC.';
  end if;

  select max(criado_em) into v_ultima from public.senhas_provisorias_log where perfil_id = p_perfil;
  if v_ultima is not null and v_ultima > now() - interval '1 minute' then
    raise exception 'Já foi gerada uma senha para esta conta agora há pouco. Espere um minuto.';
  end if;

  return jsonb_build_object('nome', v_nome, 'moderador', v_moderador);
end;
$$;


-- -----------------------------------------------------------------------------
-- 3. Registrar que a senha provisória foi gerada (SÓ a Edge Function, service_role)
-- Chamada DEPOIS que a senha já foi trocada de verdade.
-- Recebe o id da conta e o id de quem da equipe pediu.
-- Guarda o registro e APAGA o código de recuperação antigo da conta.
-- Não devolve nada.
-- -----------------------------------------------------------------------------
create or replace function public.registrar_senha_provisoria(p_perfil uuid, p_moderador uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.perfis_privados where id = p_perfil) then
    raise exception 'Conta não encontrada.';
  end if;

  insert into public.senhas_provisorias_log (perfil_id, moderador_id)
  values (p_perfil, p_moderador);

  -- O código antigo pode ter sido perdido: deixa de valer. A pessoa gera outro depois de entrar.
  delete from public.codigos_recuperacao where perfil_id = p_perfil;
end;
$$;


-- -----------------------------------------------------------------------------
-- 4. Quem pode chamar o quê
-- -----------------------------------------------------------------------------
revoke execute on function public.autorizar_senha_provisoria(uuid) from public, anon;
revoke execute on function public.registrar_senha_provisoria(uuid, uuid) from public, anon, authenticated;

grant execute on function public.autorizar_senha_provisoria(uuid) to authenticated;
grant execute on function public.registrar_senha_provisoria(uuid, uuid) to service_role;
