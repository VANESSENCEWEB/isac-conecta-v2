-- =============================================================================
-- 004 · TIRA AS FUNÇÕES DE APOIO DA API
-- Resolve 6 avisos do Security Advisor:
--   "Public / Signed-In Users Can Execute SECURITY DEFINER Function"
--
-- O que acontece:
--   Tudo que fica no schema "public" vira um endereço da API
--   (ex.: /rest/v1/rpc/eh_moderador). As funções de apoio do arquivo 002
--   só respondem "sim ou não" sobre quem chamou, mas não precisam estar expostas.
--
-- A correção:
--   1. Cria o schema "privado", que a API NÃO publica.
--   2. Move as 3 funções para lá.
--   3. As regras de RLS continuam funcionando sozinhas: o banco guarda a
--      função pelo "número" dela, não pelo nome, então mudar de schema não quebra.
--   4. Os 2 gatilhos que chamam essas funções pelo nome são recriados
--      apontando para o schema novo.
-- =============================================================================


-- 1. O schema novo.
--    "usage" = deixa anon e authenticated usarem o que tem dentro (as regras precisam),
--    mas a API não publica este schema: ninguém chama /rpc/ nessas funções.
create schema if not exists privado;
grant usage on schema privado to anon, authenticated, service_role;


-- 2. Move as funções.
alter function public.eh_moderador()             set schema privado;
alter function public.esta_suspenso()            set schema privado;
alter function public.eh_dono_do_anuncio(uuid)   set schema privado;


-- 3. Recria os gatilhos que chamam essas funções pelo nome.
--    O conteúdo é igual ao do arquivo 002; só muda "public." para "privado.".

create or replace function public.proteger_perfil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.eh_sistema() or privado.eh_moderador() then
    return new;
  end if;

  if new.id <> old.id or new.verificado <> old.verificado or new.criado_em <> old.criado_em then
    raise exception 'Você só pode alterar o seu nome e o seu bairro.';
  end if;

  return new;
end;
$$;

create or replace function public.aplicar_regras_do_anuncio()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.eh_sistema() or privado.eh_moderador() then
    return new;
  end if;

  -- CRIAR
  if tg_op = 'INSERT' then
    if privado.esta_suspenso() then
      raise exception 'Sua conta está suspensa e não pode publicar agora.';
    end if;
    new.status             := 'pendente';
    new.motivo_moderacao   := null;
    new.mensagem_moderacao := null;
    new.destaque_ate       := null;
    return new;
  end if;

  -- EDITAR
  if new.autor_id <> old.autor_id
     or new.criado_em <> old.criado_em
     or new.destaque_ate is distinct from old.destaque_ate
     or new.motivo_moderacao is distinct from old.motivo_moderacao
     or new.mensagem_moderacao is distinct from old.mensagem_moderacao then
    raise exception 'Esses campos são definidos pela moderação.';
  end if;

  -- Encerrar é sempre permitido ao dono.
  if new.status = 'encerrado' then
    return new;
  end if;

  if old.status in ('recusado', 'encerrado') then
    raise exception 'Este anúncio não pode mais ser editado. Crie um novo.';
  end if;

  if privado.esta_suspenso() then
    raise exception 'Sua conta está suspensa e não pode editar agora.';
  end if;

  -- Qualquer outra edição volta para a fila da moderação (RN01).
  new.status := 'pendente';
  return new;
end;
$$;


-- 4. As funções de gatilho também não precisam ser chamáveis pela API.
revoke execute on function public.proteger_perfil()           from public, anon, authenticated;
revoke execute on function public.aplicar_regras_do_anuncio() from public, anon, authenticated;
revoke execute on function public.marcar_atualizado_em()      from public, anon, authenticated;
