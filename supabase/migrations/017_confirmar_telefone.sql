-- =============================================================================
-- 017 · CONFIRMAR O TELEFONE PELO WHATSAPP (decisão D24, opção B)
--
-- O problema:
--   O cadastro é só telefone + senha (D05). Ninguém confere se o número é mesmo
--   da pessoa. E o WhatsApp do anúncio do morador é sempre o telefone da conta (D16).
--   Então alguém poderia criar conta com o número de OUTRA pessoa e publicar
--   anúncios que levam os interessados para o WhatsApp dela.
--
-- A solução (grátis, sem SMS e sem robô):
--   "WhatsApp ao contrário". Em vez de o ISAC mandar um código, a PESSOA manda.
--   1. No app, a pessoa gera um código de 6 números (gerar_codigo_telefone).
--   2. O app abre o WhatsApp com a mensagem pronta para o número do ISAC.
--   3. A mensagem chega VINDA do número da pessoa (o WhatsApp não deixa fingir
--      ser outro número). Isso prova que o número é dela.
--   4. Alguém da equipe digita o número de quem mandou e o código
--      (confirmar_telefone). A conta fica com o telefone confirmado.
--
-- A regra (opção B):
--   Só cria anúncio quem tem o telefone confirmado. Contam como confirmados:
--     • quem confirmou pelo código;
--     • a equipe (moderador);
--     • comércio com o selo Verificado (o ISAC já conferiu quem é).
--   Os anúncios dos convites (005) não passam por aqui: o link do convite chega
--   pelo WhatsApp do próprio dono, e eles são criados por uma função do banco.
--
-- Segurança:
--   • o código fica guardado só como "hash" (bcrypt): nem o banco mostra o número;
--   • vale 24 horas (quem confirma é um voluntário, que pode demorar) e aceita
--     no máximo 5 tentativas erradas;
--   • um código novo só depois de 1 minuto (evita abuso);
--   • só a equipe confirma; a pessoa não consegue se confirmar sozinha;
--   • a tabela dos códigos tem RLS ligado e NENHUMA política: só as funções abaixo mexem nela.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 016.
-- Testes: supabase/testes/confirmar_telefone_testes.sql
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Quando o telefone foi confirmado (vazio = ainda não confirmou)
-- -----------------------------------------------------------------------------
alter table public.perfis_privados
  add column if not exists telefone_confirmado_em timestamptz;

comment on column public.perfis_privados.telefone_confirmado_em is
  'Quando a equipe confirmou que o telefone é da pessoa (código mandado pelo WhatsApp). Vazio = não confirmado.';


-- -----------------------------------------------------------------------------
-- 2. Códigos de confirmação (um por pessoa; o novo substitui o antigo)
-- -----------------------------------------------------------------------------
create table if not exists public.codigos_telefone (
  perfil_id    uuid primary key references public.perfis_privados (id) on delete cascade,
  codigo_hash  text not null,                       -- bcrypt do código, nunca o código em si
  expira_em    timestamptz not null,
  tentativas   smallint not null default 0,         -- tentativas erradas da equipe
  criado_em    timestamptz not null default now()
);

comment on table public.codigos_telefone is
  'Código de 6 números que a pessoa manda pelo WhatsApp para confirmar o telefone. Só as funções do 017 leem.';

-- RLS ligado e sem política nenhuma: ninguém lê nem escreve direto pela API.
alter table public.codigos_telefone enable row level security;
revoke all on public.codigos_telefone from anon, authenticated;


-- -----------------------------------------------------------------------------
-- 3. O telefone desta pessoa está confirmado?
-- Fica no schema "privado" (o mesmo das outras funções de apoio, migration 004):
-- a API não publica, só as regras do banco e as funções abaixo usam.
-- O app descobre se a conta está confirmada lendo telefone_confirmado_em da própria conta.
-- Recebe o id da pessoa (padrão: quem está logado).
-- Devolve true/false. Para o id de OUTRA pessoa, só a equipe recebe a resposta
-- (os outros recebem null), para ninguém ficar sondando contas.
-- -----------------------------------------------------------------------------
create or replace function privado.telefone_confirmado(p_perfil uuid default null)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_alvo    uuid := coalesce(p_perfil, v_usuario);
begin
  if v_alvo is null then
    return false;
  end if;

  if v_alvo <> v_usuario and not privado.eh_moderador() then
    return null;
  end if;

  return exists (
    select 1
    from public.perfis_privados pp
    join public.perfis p on p.id = pp.id
    where pp.id = v_alvo
      and (pp.telefone_confirmado_em is not null or pp.papel = 'moderador' or p.verificado)
  );
end;
$$;


-- -----------------------------------------------------------------------------
-- 4. Gerar o código (quem chama é a própria pessoa, logada)
-- Não recebe nada. Devolve o código de 6 números (só esta vez; o banco guarda o hash).
-- Se o telefone já estiver confirmado, devolve null.
-- -----------------------------------------------------------------------------
create or replace function public.gerar_codigo_telefone()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_ultimo  timestamptz;
  v_codigo  text;
begin
  if v_usuario is null then
    raise exception 'Entre na sua conta para confirmar o telefone.';
  end if;

  if privado.telefone_confirmado(v_usuario) then
    return null;
  end if;

  -- Um código novo só depois de 1 minuto.
  select criado_em into v_ultimo from public.codigos_telefone where perfil_id = v_usuario;
  if v_ultimo is not null and v_ultimo > now() - interval '1 minute' then
    raise exception 'Espere um minuto para gerar outro código.';
  end if;

  -- 6 números aleatórios, com gerador seguro (gen_random_bytes), de 000000 a 999999.
  v_codigo := lpad(
    (abs(('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::int::bigint) % 1000000)::text,
    6, '0'
  );

  insert into public.codigos_telefone (perfil_id, codigo_hash, expira_em, tentativas, criado_em)
  values (v_usuario, extensions.crypt(v_codigo, extensions.gen_salt('bf')), now() + interval '24 hours', 0, now())
  on conflict (perfil_id) do update
    set codigo_hash = excluded.codigo_hash,
        expira_em   = excluded.expira_em,
        tentativas  = 0,
        criado_em   = excluded.criado_em;

  return v_codigo;
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. Confirmar (só a equipe)
-- Recebe o telefone de QUEM MANDOU a mensagem (como aparece no WhatsApp do ISAC,
-- com ou sem 55, com ou sem máscara) e o código que veio na mensagem.
-- Devolve true se confirmou; false se o código está errado (conta 1 tentativa).
-- Dá erro (com frase simples) se não achar a conta, o código venceu ou acabaram as tentativas.
-- -----------------------------------------------------------------------------
create or replace function public.confirmar_telefone(p_telefone text, p_codigo text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_digitos text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_codigo  text := regexp_replace(coalesce(p_codigo, ''), '\D', '', 'g');
  v_perfil  uuid;
  v_linha   public.codigos_telefone;
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC confirma telefones.';
  end if;

  -- O WhatsApp mostra o número com 55 na frente; a conta guarda sem.
  if length(v_digitos) in (12, 13) and left(v_digitos, 2) = '55' then
    v_digitos := substr(v_digitos, 3);
  end if;

  select id into v_perfil from public.perfis_privados where telefone = v_digitos;
  if v_perfil is null then
    raise exception 'Nenhuma conta com esse telefone. Confira o número de quem mandou a mensagem.';
  end if;

  select * into v_linha from public.codigos_telefone where perfil_id = v_perfil for update;
  if not found then
    raise exception 'Essa pessoa ainda não gerou um código no app.';
  end if;

  if v_linha.expira_em < now() then
    raise exception 'O código venceu. Peça para a pessoa gerar outro no app.';
  end if;

  if v_linha.tentativas >= 5 then
    raise exception 'Muitas tentativas erradas. Peça para a pessoa gerar outro código no app.';
  end if;

  if length(v_codigo) <> 6 or extensions.crypt(v_codigo, v_linha.codigo_hash) <> v_linha.codigo_hash then
    update public.codigos_telefone set tentativas = tentativas + 1 where perfil_id = v_perfil;
    return false;
  end if;

  update public.perfis_privados set telefone_confirmado_em = now() where id = v_perfil;
  delete from public.codigos_telefone where perfil_id = v_perfil;
  return true;
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. Regra B: só cria anúncio quem tem o telefone confirmado
-- (a política de criar anúncio do 003 ganha mais uma condição)
-- -----------------------------------------------------------------------------
drop policy if exists "anuncios: logado cria pendente" on public.anuncios;

create policy "anuncios: logado cria pendente"
  on public.anuncios for insert
  to authenticated
  with check (
    autor_id = (select auth.uid())
    and status = 'pendente'
    and not privado.esta_suspenso()
    and privado.telefone_confirmado()
  );


-- -----------------------------------------------------------------------------
-- 7. As contas de demonstração do seed (telefones fictícios 819000000xx) já
--    nascem confirmadas, para a demo e os testes continuarem funcionando.
-- -----------------------------------------------------------------------------
update public.perfis_privados
   set telefone_confirmado_em = coalesce(telefone_confirmado_em, now())
 where id::text like '00000000-0000-4000-a000-%'
   and telefone like '819000000%';


-- -----------------------------------------------------------------------------
-- 8. Quem pode chamar o quê
-- -----------------------------------------------------------------------------
revoke execute on function privado.telefone_confirmado(uuid) from public, anon;
revoke execute on function public.gerar_codigo_telefone() from public, anon;
revoke execute on function public.confirmar_telefone(text, text) from public, anon;

grant execute on function privado.telefone_confirmado(uuid) to authenticated;
grant execute on function public.gerar_codigo_telefone() to authenticated;
grant execute on function public.confirmar_telefone(text, text) to authenticated;
