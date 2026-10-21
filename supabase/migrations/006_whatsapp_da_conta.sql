-- =============================================================================
-- 006 · O WHATSAPP DO ANÚNCIO DO MORADOR É O DA CONTA DELE
--
-- Para que serve: ninguém publica um anúncio com o número de outra pessoa.
-- Quando o morador cria ou edita um anúncio, o banco troca o WhatsApp pelo
-- telefone da conta (o mesmo do login), não importa o que o app mandou.
--
-- Quem fica de fora da regra:
--   • comércio verificado (papel 'comercio', depois do selo aprovado): pode usar
--     o número da loja. O ISAC já conhece quem é (RN07).
--   • moderação e sistema (seed, SQL Editor, Edge Functions com a chave de servidor).
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 005.
-- Testes: supabase/testes/whatsapp_testes.sql
-- =============================================================================

-- Troca o WhatsApp do anúncio pelo telefone da conta de quem publica.
-- "security definer" para ler o telefone em perfis_privados por dentro do banco.
create or replace function privado.usar_whatsapp_da_conta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_telefone  text;
  v_papel     text;
begin
  if public.eh_sistema() or privado.eh_moderador() then
    return new;
  end if;

  select telefone, papel into v_telefone, v_papel
  from public.perfis_privados
  where id = (select auth.uid());

  -- Comércio verificado pode usar outro número (o da loja)
  if v_papel = 'comercio' then
    return new;
  end if;

  -- Morador: sempre o telefone da conta, com o 55 do Brasil (formato de anuncios.whatsapp)
  if v_telefone is not null then
    new.whatsapp := '55' || v_telefone;
  end if;

  return new;
end;
$$;

create trigger anuncios_whatsapp_da_conta
  before insert or update of whatsapp on public.anuncios
  for each row execute function privado.usar_whatsapp_da_conta();

revoke execute on function privado.usar_whatsapp_da_conta() from public, anon, authenticated;
