-- =============================================================================
-- 012 · ÁREA DO COMÉRCIO (Etapa 10a)
--
-- Para que serve:
--   1. Planos de destaque com preço FIXO no banco (D22): Semanal R$ 15 (7 dias) e
--      Mensal R$ 30 (30 dias). O app nunca manda o valor: assim ninguém contrata por R$ 0.
--   2. contratar_destaque: o comércio contrata para um anúncio dele que está no ar.
--      O pagamento é SIMULADO (D08): o banco gera um código de comprovante de teste.
--      O destaque nasce "em_analise" e só vale depois que a equipe aprova (RN06).
--      Se o anúncio já está em destaque, a renovação começa quando o atual acabar.
--   3. decidir_destaque: a equipe aprova, recusa (com motivo) ou retira na hora (RN06).
--   4. pedir_selo / decidir_selo (RN07): qualquer pessoa com conta pede o selo
--      "Verificado" com o nome do comércio, o endereço e o Instagram. Aprovado, a conta
--      vira "comércio" e ganha o selo (o gatilho do 002 faz isso).
--   5. As gravações diretas pela API ficam fechadas: só estas funções gravam.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 011.
-- Testes: supabase/testes/comercio_testes.sql
-- =============================================================================

-- O motivo da recusa (ou da retirada), que o comércio lê no app.
alter table public.destaques
  add column if not exists motivo text check (motivo is null or char_length(motivo) <= 300);


-- -----------------------------------------------------------------------------
-- 0. Os planos (o único lugar com os preços; o app mostra os mesmos números)
-- -----------------------------------------------------------------------------
create or replace function privado.plano_de_destaque(p_plano text, out dias integer, out valor numeric)
language sql
immutable
set search_path = ''
as $$
  select p.dias, p.valor
  from (values ('Semanal', 7, 15.00::numeric), ('Mensal', 30, 30.00::numeric)) as p (nome, dias, valor)
  where p.nome = p_plano;
$$;

revoke execute on function privado.plano_de_destaque(text) from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- 1. Contratar destaque (comércio)
-- -----------------------------------------------------------------------------
create or replace function public.contratar_destaque(p_anuncio_id uuid, p_plano text, p_aceitou boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pessoa  uuid := (select auth.uid());
  v_papel   text;
  v_dias    integer;
  v_valor   numeric;
  v_autor   uuid;
  v_status  text;
  v_codigo  text;
  v_id      uuid;
begin
  if v_pessoa is null then
    raise exception 'Entre na sua conta para contratar o destaque.';
  end if;

  select papel into v_papel from public.perfis_privados where id = v_pessoa;

  if v_papel is distinct from 'comercio' then
    raise exception 'O destaque é para comércios. Peça o selo Verificado primeiro.';
  end if;

  if privado.esta_suspenso() then
    raise exception 'Sua conta está suspensa e não pode contratar agora.';
  end if;

  if p_aceitou is not true then
    raise exception 'Para contratar, aceite o Termo de Destaque e a Política de privacidade.';
  end if;

  select dias, valor into v_dias, v_valor from privado.plano_de_destaque(p_plano);

  if v_dias is null then
    raise exception 'Escolha o plano Semanal ou Mensal.';
  end if;

  select autor_id, status into v_autor, v_status from public.anuncios where id = p_anuncio_id;

  if v_autor is distinct from v_pessoa then
    raise exception 'Escolha um anúncio seu.';
  end if;

  if v_status <> 'ativo' then
    raise exception 'O anúncio precisa estar no ar (aprovado) para ganhar destaque.';
  end if;

  if exists (select 1 from public.destaques where anuncio_id = p_anuncio_id and status = 'em_analise') then
    raise exception 'Este anúncio já tem um destaque em análise. Aguarde a equipe do ISAC.';
  end if;

  -- Código do comprovante de TESTE (pagamento simulado, D08).
  v_codigo := 'TESTE-' || upper(encode(extensions.gen_random_bytes(4), 'hex'));

  insert into public.destaques (anuncio_id, perfil_id, plano, valor, status, pagamento_simulado,
                                codigo_comprovante, aceitou_termo_destaque_em)
  values (p_anuncio_id, v_pessoa, p_plano, v_valor, 'em_analise', true, v_codigo, now())
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'plano', p_plano, 'valor', v_valor, 'dias', v_dias, 'codigo', v_codigo);
end;
$$;

revoke execute on function public.contratar_destaque(uuid, text, boolean) from public, anon;
grant execute on function public.contratar_destaque(uuid, text, boolean) to authenticated;


-- -----------------------------------------------------------------------------
-- 2. A equipe decide o destaque: aprovar, recusar ou retirar na hora (RN06)
-- -----------------------------------------------------------------------------
create or replace function public.decidir_destaque(p_destaque_id uuid, p_acao text, p_motivo text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_destaque public.destaques%rowtype;
  v_motivo   text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_dias     integer;
  v_inicio   timestamptz;
  v_atual    timestamptz;
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC decide os destaques.' using errcode = '42501';
  end if;

  if p_acao not in ('aprovar', 'recusar', 'retirar') then
    raise exception 'Ação inválida. Use aprovar, recusar ou retirar.';
  end if;

  if p_acao in ('recusar', 'retirar') and (v_motivo is null or char_length(v_motivo) < 3 or char_length(v_motivo) > 300) then
    raise exception 'Escreva o motivo (de 3 a 300 caracteres). O comércio vai ler.';
  end if;

  select * into v_destaque from public.destaques where id = p_destaque_id for update;

  if not found then
    raise exception 'Destaque não encontrado.';
  end if;

  if p_acao = 'retirar' then
    if v_destaque.status <> 'ativo' then
      raise exception 'Só dá para retirar um destaque ativo.';
    end if;

    update public.destaques set status = 'removido', motivo = v_motivo where id = p_destaque_id;
    return 'removido';
  end if;

  if v_destaque.status <> 'em_analise' then
    raise exception 'Este destaque já foi decidido. Atualize a lista.';
  end if;

  if p_acao = 'recusar' then
    update public.destaques set status = 'removido', motivo = v_motivo where id = p_destaque_id;
    return 'removido';
  end if;

  -- Aprovar: o anúncio precisa continuar no ar.
  if not exists (select 1 from public.anuncios where id = v_destaque.anuncio_id and status = 'ativo') then
    raise exception 'O anúncio saiu do ar. Recuse o destaque com um motivo.';
  end if;

  select dias into v_dias from privado.plano_de_destaque(v_destaque.plano);

  -- Renovação: começa quando o destaque atual acabar (assim ninguém perde dias pagos).
  select max(fim) into v_atual from public.destaques
  where anuncio_id = v_destaque.anuncio_id and status = 'ativo' and fim > now();

  v_inicio := greatest(now(), coalesce(v_atual, now()));

  -- O destaque que está acabando vira "expirado" (o novo continua a partir do fim dele).
  update public.destaques set status = 'expirado'
  where anuncio_id = v_destaque.anuncio_id and status = 'ativo' and id <> p_destaque_id;

  update public.destaques
  set status = 'ativo', inicio = v_inicio, fim = v_inicio + make_interval(days => coalesce(v_dias, 7)), motivo = null
  where id = p_destaque_id;

  return 'ativo';
end;
$$;

revoke execute on function public.decidir_destaque(uuid, text, text) from public, anon;
grant execute on function public.decidir_destaque(uuid, text, text) to authenticated;

-- Ajuste no gatilho do 002: quando um destaque sai de "ativo", a data da vitrine
-- (anuncios.destaque_ate) passa a ser a do outro destaque ativo do anúncio, se houver.
-- Antes ela era apagada sempre, o que podia tirar do destaque um anúncio renovado.
create or replace function public.aplicar_destaque()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'ativo' then
    update public.anuncios set destaque_ate = new.fim where id = new.anuncio_id;
  elsif tg_op = 'UPDATE' and old.status = 'ativo' then
    update public.anuncios
    set destaque_ate = (select max(fim) from public.destaques
                        where anuncio_id = new.anuncio_id and status = 'ativo' and id <> new.id)
    where id = new.anuncio_id;
  end if;
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- 3. Selo "Verificado" (RN07)
-- -----------------------------------------------------------------------------
create or replace function public.pedir_selo(p_nome_comercio text, p_endereco text, p_instagram text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pessoa    uuid := (select auth.uid());
  v_nome      text := nullif(btrim(coalesce(p_nome_comercio, '')), '');
  v_endereco  text := nullif(btrim(coalesce(p_endereco, '')), '');
  v_instagram text := nullif(ltrim(btrim(coalesce(p_instagram, '')), '@'), '');
  v_id        uuid;
begin
  if v_pessoa is null then
    raise exception 'Entre na sua conta para pedir o selo.';
  end if;

  if privado.esta_suspenso() then
    raise exception 'Sua conta está suspensa e não pode pedir o selo agora.';
  end if;

  if exists (select 1 from public.perfis where id = v_pessoa and verificado) then
    raise exception 'Sua conta já tem o selo Verificado.';
  end if;

  if exists (select 1 from public.pedidos_selo where perfil_id = v_pessoa and status = 'em_analise') then
    raise exception 'Você já tem um pedido em análise. Aguarde a equipe do ISAC.';
  end if;

  if v_nome is null or char_length(v_nome) < 2 or char_length(v_nome) > 80 then
    raise exception 'Escreva o nome do comércio (de 2 a 80 caracteres).';
  end if;

  if v_endereco is null or char_length(v_endereco) < 5 or char_length(v_endereco) > 160 then
    raise exception 'Escreva o endereço do ponto (rua, número e bairro).';
  end if;

  -- Instagram: só o @ da conta (letras, números, ponto e sublinhado, até 30).
  if v_instagram is not null and v_instagram !~ '^[A-Za-z0-9._]{1,30}$' then
    raise exception 'Instagram inválido. Escreva só o @ da conta, como @padaria.do.cabo.';
  end if;

  insert into public.pedidos_selo (perfil_id, nome_comercio, endereco, instagram, status)
  values (v_pessoa, v_nome, v_endereco, v_instagram, 'em_analise')
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.pedir_selo(text, text, text) from public, anon;
grant execute on function public.pedir_selo(text, text, text) to authenticated;


create or replace function public.decidir_selo(p_pedido_id uuid, p_aprovar boolean, p_motivo text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC decide os selos.' using errcode = '42501';
  end if;

  if not p_aprovar and (v_motivo is null or char_length(v_motivo) < 3 or char_length(v_motivo) > 300) then
    raise exception 'Escreva o motivo (de 3 a 300 caracteres). A pessoa vai ler.';
  end if;

  select status into v_status from public.pedidos_selo where id = p_pedido_id for update;

  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  if v_status <> 'em_analise' then
    raise exception 'Este pedido já foi decidido. Atualize a lista.';
  end if;

  -- O gatilho pedidos_selo_decisao (002) dá o selo e muda a conta para "comércio".
  update public.pedidos_selo
  set status = case when p_aprovar then 'aprovado' else 'recusado' end,
      motivo = case when p_aprovar then null else v_motivo end
  where id = p_pedido_id;

  return case when p_aprovar then 'aprovado' else 'recusado' end;
end;
$$;

revoke execute on function public.decidir_selo(uuid, boolean, text) from public, anon;
grant execute on function public.decidir_selo(uuid, boolean, text) to authenticated;


-- -----------------------------------------------------------------------------
-- 4. Fecha as gravações diretas: só as funções acima gravam (valor e prazo seguros)
-- -----------------------------------------------------------------------------
drop policy if exists "destaques: dono contrata para o proprio anuncio" on public.destaques;
drop policy if exists "destaques: moderacao decide" on public.destaques;
drop policy if exists "pedidos_selo: logado pede para si" on public.pedidos_selo;
drop policy if exists "pedidos_selo: moderacao decide" on public.pedidos_selo;
