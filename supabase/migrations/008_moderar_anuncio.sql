-- =============================================================================
-- 008 · MODERAR UM ANÚNCIO (Etapa 9)
--
-- Para que serve: a equipe do ISAC aprova, pede ajuste ou recusa um anúncio
-- pendente, e a decisão fica registrada no histórico (moderacao_log).
--
-- Por que uma função, e não dois comandos soltos no app:
--   • As duas gravações (mudar o anúncio e registrar no histórico) acontecem
--     juntas. Se uma falhar, nenhuma fica gravada.
--   • As regras ficam no banco: Pedir ajuste e Recusar exigem motivo e mensagem
--     (RF33), e só anúncio "pendente" pode ser decidido. Se duas pessoas da equipe
--     abrirem o mesmo anúncio, só a primeira decisão vale.
--
-- Segurança: a função é "security invoker", ou seja, roda com as permissões de
-- quem chamou. O RLS continua valendo: só moderador consegue mudar o anúncio e
-- escrever no histórico. A checagem do começo só deixa a mensagem de erro mais clara.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 007.
-- Testes: supabase/testes/moderacao_testes.sql
-- =============================================================================

create or replace function public.moderar_anuncio(
  p_anuncio_id uuid,
  p_acao       text,
  p_motivo     text default null,
  p_mensagem   text default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_status_atual text;
  v_status_novo  text;
  v_motivo       text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_mensagem     text := nullif(btrim(coalesce(p_mensagem, '')), '');
begin
  -- 1. Só a equipe do ISAC
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC pode moderar anúncios.' using errcode = '42501';
  end if;

  -- 2. A ação precisa ser uma das três
  if p_acao not in ('aprovar', 'ajuste', 'recusar') then
    raise exception 'Ação inválida. Use aprovar, ajuste ou recusar.';
  end if;

  -- 3. Pedir ajuste e Recusar: motivo e mensagem obrigatórios (RF33)
  if p_acao in ('ajuste', 'recusar') and (v_motivo is null or v_mensagem is null) then
    raise exception 'Escolha o motivo e escreva a mensagem para quem anunciou.';
  end if;

  if char_length(coalesce(v_motivo, '')) > 120 or char_length(coalesce(v_mensagem, '')) > 500 then
    raise exception 'O motivo vai até 120 caracteres e a mensagem até 500.';
  end if;

  -- 4. Trava a linha do anúncio até o fim (evita duas decisões ao mesmo tempo)
  select status into v_status_atual
  from public.anuncios
  where id = p_anuncio_id
  for update;

  if not found then
    raise exception 'Anúncio não encontrado.';
  end if;

  if v_status_atual <> 'pendente' then
    raise exception 'Este anúncio já foi decidido (está "%"). Atualize a fila.', v_status_atual;
  end if;

  v_status_novo := case p_acao
    when 'aprovar' then 'ativo'
    when 'ajuste'  then 'ajuste'
    else 'recusado'
  end;

  -- 5. Muda o anúncio. Ao aprovar, apaga motivo e mensagem antigos.
  update public.anuncios
  set status             = v_status_novo,
      motivo_moderacao   = case when p_acao = 'aprovar' then null else v_motivo end,
      mensagem_moderacao = case when p_acao = 'aprovar' then null else v_mensagem end
  where id = p_anuncio_id;

  -- 6. Registra quem decidiu o quê
  insert into public.moderacao_log (anuncio_id, moderador_id, acao, motivo, mensagem)
  values (p_anuncio_id, (select auth.uid()), p_acao, v_motivo, v_mensagem);

  return v_status_novo;
end;
$$;

-- Visitante não chama. A pessoa logada chama, mas o RLS e o passo 1 barram quem não é da equipe.
revoke execute on function public.moderar_anuncio(uuid, text, text, text) from public, anon;
grant execute on function public.moderar_anuncio(uuid, text, text, text) to authenticated;
