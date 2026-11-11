-- =============================================================================
-- 018 · CÓDIGO DE RECUPERAÇÃO DA SENHA (decisão D25, camada 1)
--
-- O problema:
--   O login é telefone + senha, sem e-mail e sem SMS (D05). Quem esquece a senha
--   hoje precisa falar com o ISAC, e a equipe troca a senha no painel do Supabase.
--
-- A solução (grátis, sem SMS, sem e-mail e sem ninguém da equipe):
--   • A pessoa tem UM código de recuperação de 12 caracteres (ex.: K7QM-4TXD-9HWB).
--     O app mostra o código no cadastro, e quem já tem conta gera o primeiro em
--     Perfil → Meus dados. Ela anota ou tira um print.
--   • Quem esquecer a senha informa telefone + código + senha nova. Uma Edge
--     Function (que guarda a chave service_role) confere o código e troca a senha.
--   • Cada código vale UMA vez: depois de usado, o banco gera outro (a Edge Function
--     mostra o novo na tela).
--
-- Este arquivo é só o BANCO. A Edge Function e as telas vêm nas próximas etapas.
--
-- Segurança:
--   • o código fica guardado só como "hash" (bcrypt): nem o banco mostra o código;
--   • 12 caracteres de um alfabeto de 32 (sem 0, O, 1, I): 60 bits, impossível de adivinhar;
--   • 5 erros seguidos bloqueiam a recuperação daquela conta por 30 minutos;
--   • a tabela tem RLS ligado e NENHUMA política: só as funções abaixo mexem nela;
--   • conferir e renovar o código só funcionam com a chave service_role (Edge Function):
--     nem o app logado nem o visitante chamam essas duas funções;
--   • a conferência responde "null" tanto para telefone inexistente quanto para código
--     errado, para ninguém descobrir quais telefones têm conta.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 017.
-- Testes: supabase/testes/codigo_recuperacao_testes.sql
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. A tabela dos códigos (um por pessoa; o novo substitui o antigo)
-- -----------------------------------------------------------------------------
create table if not exists public.codigos_recuperacao (
  perfil_id      uuid primary key references public.perfis_privados (id) on delete cascade,
  codigo_hash    text not null,                      -- bcrypt do código, nunca o código em si
  tentativas     smallint not null default 0,        -- erros seguidos
  bloqueado_ate  timestamptz,                        -- vazio = não está bloqueado
  criado_em      timestamptz not null default now()
);

comment on table public.codigos_recuperacao is
  'Código de recuperação da senha (hash). Só as funções do 018 leem e escrevem.';

-- RLS ligado e sem política nenhuma: ninguém lê nem escreve direto pela API.
alter table public.codigos_recuperacao enable row level security;
revoke all on public.codigos_recuperacao from anon, authenticated;


-- -----------------------------------------------------------------------------
-- 2. Sorteia um código novo (ferramenta interna, fica fora da API)
-- Não recebe nada. Devolve 12 caracteres sem hífen, ex.: K7QM4TXD9HWB.
-- O alfabeto tem 32 símbolos (A-Z sem I e O, e 2-9), então "byte % 32" não
-- favorece nenhum símbolo (256 é divisível por 32).
-- -----------------------------------------------------------------------------
create or replace function privado.sortear_codigo_recuperacao()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  c_alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes    bytea := extensions.gen_random_bytes(12);
  v_codigo   text := '';
  i          int;
begin
  for i in 0..11 loop
    v_codigo := v_codigo || substr(c_alfabeto, (get_byte(v_bytes, i) % 32) + 1, 1);
  end loop;

  return v_codigo;
end;
$$;


-- -----------------------------------------------------------------------------
-- 3. Limpa o que a pessoa digitou: tira hífen e espaço e deixa em MAIÚSCULAS
-- (aceita "k7qm-4txd-9hwb", "K7QM 4TXD 9HWB" ou "K7QM4TXD9HWB")
-- Recebe o texto. Devolve só letras e números, em maiúsculas.
-- -----------------------------------------------------------------------------
create or replace function privado.limpar_codigo_recuperacao(p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$
  select upper(regexp_replace(coalesce(p_texto, ''), '[^A-Za-z0-9]', '', 'g'));
$$;


-- -----------------------------------------------------------------------------
-- 4. Guarda um código novo para uma conta (ferramenta interna)
-- Recebe o id da pessoa. Devolve o código no formato XXXX-XXXX-XXXX (só esta vez:
-- o banco guarda apenas o hash). Zera as tentativas e o bloqueio.
-- -----------------------------------------------------------------------------
create or replace function privado.guardar_codigo_recuperacao(p_perfil uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_codigo text := privado.sortear_codigo_recuperacao();
begin
  insert into public.codigos_recuperacao (perfil_id, codigo_hash, tentativas, bloqueado_ate, criado_em)
  values (p_perfil, extensions.crypt(v_codigo, extensions.gen_salt('bf')), 0, null, now())
  on conflict (perfil_id) do update
    set codigo_hash   = excluded.codigo_hash,
        tentativas    = 0,
        bloqueado_ate = null,
        criado_em     = excluded.criado_em;

  return substr(v_codigo, 1, 4) || '-' || substr(v_codigo, 5, 4) || '-' || substr(v_codigo, 9, 4);
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. A pessoa gera o código dela (cadastro novo ou Perfil → Meus dados)
-- Não recebe nada (usa quem está logado). Devolve o código, só desta vez.
-- Gerar outro substitui o antigo (o antigo para de valer na hora).
-- Pede 1 minuto entre um código e outro, para ninguém ficar martelando o banco.
-- -----------------------------------------------------------------------------
create or replace function public.gerar_codigo_recuperacao()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_ultimo  timestamptz;
begin
  if v_usuario is null then
    raise exception 'Entre na sua conta para gerar o código de recuperação.';
  end if;

  select criado_em into v_ultimo from public.codigos_recuperacao where perfil_id = v_usuario;
  if v_ultimo is not null and v_ultimo > now() - interval '1 minute' then
    raise exception 'Espere um minuto para gerar outro código.';
  end if;

  return privado.guardar_codigo_recuperacao(v_usuario);
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. A pessoa já tem um código? (para o Meus dados mostrar "Gerar" ou "Gerar outro")
-- Não recebe nada. Devolve true/false; para visitante, false.
-- Nunca devolve nem dá pistas do código.
-- -----------------------------------------------------------------------------
create or replace function public.tem_codigo_recuperacao()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.codigos_recuperacao where perfil_id = (select auth.uid())
  );
$$;


-- -----------------------------------------------------------------------------
-- 7. Conferir o código (SÓ a Edge Function, com a chave service_role)
-- Recebe o telefone (como a pessoa digitou, com ou sem máscara e com ou sem 55)
-- e o código (com ou sem hífen).
-- Devolve o id da conta se estiver certo. Devolve null se o telefone não existe,
-- se a conta não tem código ou se o código está errado (e aí conta 1 erro).
-- Dá erro "Muitas tentativas…" se a conta estiver bloqueada.
-- Depois de trocar a senha, a Edge Function chama renovar_codigo_recuperacao.
-- -----------------------------------------------------------------------------
create or replace function public.conferir_codigo_recuperacao(p_telefone text, p_codigo text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_digitos text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_codigo  text := privado.limpar_codigo_recuperacao(p_codigo);
  v_perfil  uuid;
  v_linha   public.codigos_recuperacao;
begin
  -- O WhatsApp e muita gente digitam o 55; a conta guarda sem.
  if length(v_digitos) in (12, 13) and left(v_digitos, 2) = '55' then
    v_digitos := substr(v_digitos, 3);
  end if;

  select id into v_perfil from public.perfis_privados where telefone = v_digitos;
  if v_perfil is null then
    return null;
  end if;

  select * into v_linha from public.codigos_recuperacao where perfil_id = v_perfil for update;
  if not found then
    return null;
  end if;

  if v_linha.bloqueado_ate is not null and v_linha.bloqueado_ate > now() then
    raise exception 'Muitas tentativas. Tente de novo mais tarde ou fale com o ISAC.';
  end if;

  if length(v_codigo) <> 12 or extensions.crypt(v_codigo, v_linha.codigo_hash) <> v_linha.codigo_hash then
    -- 5 erros seguidos: bloqueia por 30 minutos e zera a conta de erros.
    if v_linha.tentativas + 1 >= 5 then
      update public.codigos_recuperacao
         set tentativas = 0, bloqueado_ate = now() + interval '30 minutes'
       where perfil_id = v_perfil;
    else
      update public.codigos_recuperacao set tentativas = tentativas + 1 where perfil_id = v_perfil;
    end if;
    return null;
  end if;

  -- Acertou: zera os erros. (O código só é trocado depois que a senha mudar de verdade.)
  update public.codigos_recuperacao set tentativas = 0, bloqueado_ate = null where perfil_id = v_perfil;
  return v_perfil;
end;
$$;


-- -----------------------------------------------------------------------------
-- 8. Trocar o código depois de usado (SÓ a Edge Function, com a chave service_role)
-- Recebe o id da conta. Devolve o código novo (XXXX-XXXX-XXXX), que a tela mostra.
-- Fica separado do "conferir" de propósito: se a troca da senha falhar, a pessoa
-- ainda tem o código antigo e pode tentar de novo.
-- -----------------------------------------------------------------------------
create or replace function public.renovar_codigo_recuperacao(p_perfil uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.perfis_privados where id = p_perfil) then
    raise exception 'Conta não encontrada.';
  end if;

  return privado.guardar_codigo_recuperacao(p_perfil);
end;
$$;


-- -----------------------------------------------------------------------------
-- 9. Quem pode chamar o quê
-- -----------------------------------------------------------------------------
revoke execute on function privado.sortear_codigo_recuperacao() from public, anon, authenticated;
revoke execute on function privado.limpar_codigo_recuperacao(text) from public, anon, authenticated;
revoke execute on function privado.guardar_codigo_recuperacao(uuid) from public, anon, authenticated;
revoke execute on function public.gerar_codigo_recuperacao() from public, anon;
revoke execute on function public.tem_codigo_recuperacao() from public, anon;
revoke execute on function public.conferir_codigo_recuperacao(text, text) from public, anon, authenticated;
revoke execute on function public.renovar_codigo_recuperacao(uuid) from public, anon, authenticated;

grant execute on function public.gerar_codigo_recuperacao() to authenticated;
grant execute on function public.tem_codigo_recuperacao() to authenticated;
grant execute on function public.conferir_codigo_recuperacao(text, text) to service_role;
grant execute on function public.renovar_codigo_recuperacao(uuid) to service_role;
