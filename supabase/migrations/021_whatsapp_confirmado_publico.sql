-- =============================================================================
-- 021: "WhatsApp confirmado" PÚBLICO (só um sim/não)
--
-- Por quê: quem vê um anúncio quer saber se o WhatsApp de quem anuncia já foi
-- conferido pela equipe do ISAC. Hoje isso fica só em perfis_privados
-- (telefone_confirmado_em), que ninguém além do dono e da equipe lê.
--
-- Como: uma coluna booleana em perfis (que é pública) com SÓ o sim/não.
-- O telefone, o código e a data da confirmação continuam privados.
--   true  = o telefone foi confirmado pela equipe (ou é conta da equipe, ou comércio verificado)
--   false = ainda não confirmou
--
-- Segurança:
--   • A pessoa NÃO consegue mudar essa coluna sozinha (o gatilho proteger_perfil barra).
--   • Quem mantém a coluna certa são dois gatilhos que reagem à confirmação.
--   • Pode rodar mais de uma vez sem estragar nada.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. A coluna pública (só sim/não)
-- -----------------------------------------------------------------------------
alter table public.perfis
  add column if not exists whatsapp_confirmado boolean not null default false;

comment on column public.perfis.whatsapp_confirmado is
  'Sim/não público: o WhatsApp desta pessoa já foi confirmado pela equipe do ISAC. Mantida por gatilho; a pessoa não altera.';


-- -----------------------------------------------------------------------------
-- 2. Recalcula o sim/não de uma pessoa
-- Regra igual à da função privado.telefone_confirmado (migration 017):
-- código confirmado pela equipe, conta da equipe ou comércio Verificado.
-- -----------------------------------------------------------------------------
create or replace function public.sincronizar_whatsapp_confirmado(p_perfil uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.perfis p
     set whatsapp_confirmado = exists (
           select 1
             from public.perfis_privados pp
            where pp.id = p.id
              and (pp.telefone_confirmado_em is not null or pp.papel = 'moderador' or p.verificado)
         )
   where p.id = p_perfil;
end;
$$;

-- Ninguém chama direto pela API: só os gatilhos abaixo.
revoke execute on function public.sincronizar_whatsapp_confirmado(uuid) from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- 3. Gatilhos: quando a confirmação (ou o papel, ou o selo de comércio) muda
-- -----------------------------------------------------------------------------
create or replace function public.ao_mudar_confirmacao_do_telefone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.sincronizar_whatsapp_confirmado(new.id);
  return new;
end;
$$;

revoke execute on function public.ao_mudar_confirmacao_do_telefone() from public, anon, authenticated;

drop trigger if exists privados_sincronizar_whatsapp on public.perfis_privados;
create trigger privados_sincronizar_whatsapp
  after insert or update of telefone_confirmado_em, papel on public.perfis_privados
  for each row execute function public.ao_mudar_confirmacao_do_telefone();

drop trigger if exists perfis_sincronizar_whatsapp on public.perfis;
create trigger perfis_sincronizar_whatsapp
  after update of verificado on public.perfis
  for each row execute function public.ao_mudar_confirmacao_do_telefone();


-- -----------------------------------------------------------------------------
-- 4. Proteção: a pessoa troca nome e bairro, nada além disso
-- (o mesmo gatilho do 004, agora também barrando whatsapp_confirmado)
-- -----------------------------------------------------------------------------
create or replace function public.proteger_perfil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.eh_sistema() or privado.eh_moderador() then
    return new;
  end if;

  if new.id <> old.id
     or new.verificado <> old.verificado
     or new.criado_em <> old.criado_em
     or new.whatsapp_confirmado is distinct from old.whatsapp_confirmado then
    raise exception 'Você só pode alterar o seu nome e o seu bairro.';
  end if;

  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. Quem já está confirmado hoje passa a aparecer como confirmado
-- -----------------------------------------------------------------------------
update public.perfis p
   set whatsapp_confirmado = true
 where exists (
         select 1
           from public.perfis_privados pp
          where pp.id = p.id
            and (pp.telefone_confirmado_em is not null or pp.papel = 'moderador' or p.verificado)
       )
   and not p.whatsapp_confirmado;


-- Gatilho de função: não precisa ser chamável pela API (igual ao 004).
revoke execute on function public.proteger_perfil() from public, anon, authenticated;
