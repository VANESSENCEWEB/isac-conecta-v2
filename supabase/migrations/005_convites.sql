-- =============================================================================
-- 005 · CONVITES (o ISAC importa o grupo e convida o dono de cada anúncio)
--
-- Como funciona (decisão D15, em docs/10-decisoes.md):
--   1. O moderador importa a conversa do grupo. Cada anúncio de outra pessoa vira
--      um CONVITE (um rascunho), que NÃO aparece na vitrine.
--   2. O moderador toca em "Convidar": o app abre o WhatsApp do ISAC com a
--      mensagem pronta e o link do convite (isacconecta.app/convite/CODIGO).
--   3. O dono abre o link, entra com o telefone dele e confirma. Aí o rascunho
--      vira um anúncio dele, "pendente", e segue para a moderação como qualquer outro.
--   4. Ninguém confirmou em 7 dias? O rascunho é apagado (nome, telefone e texto juntos).
--
-- Regras de LGPD e do WhatsApp que este arquivo garante:
--   • Um convite só por pessoa: o telefone que já foi convidado não recebe outro.
--   • "Não quero" ou "SAIR": o telefone entra na lista de não contatar, para sempre.
--   • A lista guarda só um "resumo" do telefone (hash), não o número.
--   • O link mostra o anúncio, mas nunca o nome, o telefone ou o texto original.
--   • Só o dono do telefone consegue aceitar.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- Ordem: depois do 004. Testes: supabase/testes/convites_testes.sql
--
-- Para estudar:
--   hash (sha256)  → transforma "81999990000" num código de 64 letras. Dá para comparar
--                    ("esse telefone já está na lista?"), mas não dá para ler o número de volta.
--                    Atenção: como telefones são poucos, um hash não é segredo absoluto.
--                    Ele protege contra quem bate o olho na tabela, e por isso a tabela também
--                    fica fechada (RLS sem nenhuma regra de leitura).
--   returning null → num gatilho "before insert", devolver null CANCELA aquela linha.
--   current_user   → o papel do banco que está rodando agora. Dentro de uma função
--                    "security definer" é o dono do banco; pela API é "anon" ou "authenticated".
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. TABELA DE CONVITES
-- Um rascunho de anúncio que o ISAC achou no grupo, esperando o dono confirmar.
-- -----------------------------------------------------------------------------
create table public.convites (
  id             uuid primary key default gen_random_uuid(),

  -- O código do link. 32 letras aleatórias: impossível de adivinhar.
  codigo         text not null unique default encode(extensions.gen_random_bytes(16), 'hex')
                   check (codigo ~ '^[0-9a-f]{32}$'),
  criado_por     uuid references public.perfis (id) on delete set null,  -- o moderador que importou

  -- De onde veio (dados PESSOAIS: apagados quando o convite é respondido ou vence)
  grupo          text check (char_length(grupo) <= 80),          -- ex.: "Grupo do bairro"
  nome_no_grupo  text check (char_length(nome_no_grupo) <= 60),  -- como a pessoa aparece no grupo
  telefone       text check (telefone ~ '^[0-9]{10,11}$'),       -- com DDD, sem o 55; null = sem número
  texto_original text check (char_length(texto_original) <= 4000),
  alerta         text check (char_length(alerta) <= 300),        -- alerta da IA (golpe, item proibido)

  -- O rascunho do anúncio (o que a IA montou)
  categoria_id   integer not null references public.categorias (id),
  titulo         text not null check (char_length(titulo) between 3 and 80),
  descricao      text not null default '' check (char_length(descricao) <= 1000),
  preco          numeric(10, 2) check (preco is null or preco >= 0),
  tipo_preco     text not null default 'a_combinar'
                   check (tipo_preco in ('valor', 'a_combinar', 'gratis', 'diaria', 'salario')),
  bairro         text check (char_length(bairro) <= 60),

  -- Andamento
  --   rascunho  → importado, ainda não convidado
  --   convidado → o convite foi mandado; o link funciona
  --   aceito    → o dono confirmou (anuncio_id aponta para o anúncio criado)
  --   recusado  → o dono disse "não quero" (ou pediu SAIR)
  status         text not null default 'rascunho'
                   check (status in ('rascunho', 'convidado', 'aceito', 'recusado')),
  -- Preenchido sozinho na importação: 'ja_convidado' = essa pessoa já recebeu um convite antes
  bloqueio       text check (bloqueio in ('ja_convidado')),
  convidado_em   timestamptz,
  respondido_em  timestamptz,
  anuncio_id     uuid references public.anuncios (id) on delete set null,
  expira_em      timestamptz not null default now() + interval '7 days',
  criado_em      timestamptz not null default now(),

  constraint convite_a_combinar_sem_valor check (tipo_preco <> 'a_combinar' or preco is null),
  constraint convite_gratis_e_zero       check (tipo_preco <> 'gratis' or coalesce(preco, 0) = 0)
);

comment on table public.convites is 'Anúncios achados no grupo pelo ISAC, esperando o dono confirmar. Não aparecem na vitrine.';

create index convites_fila_idx      on public.convites (status, criado_em desc);  -- a fila do moderador
create index convites_telefone_idx  on public.convites (telefone) where telefone is not null;
create index convites_vencidos_idx  on public.convites (expira_em) where status in ('rascunho', 'convidado');
create index convites_criado_por_idx on public.convites (criado_por);
create index convites_categoria_idx on public.convites (categoria_id);
create index convites_anuncio_idx   on public.convites (anuncio_id);


-- -----------------------------------------------------------------------------
-- 2. HISTÓRICO DE CONTATO (a lista de "não convidar de novo")
-- Guarda só o hash do telefone e as datas. Sem nome, sem número.
-- -----------------------------------------------------------------------------
create table public.historico_contato (
  telefone_hash  text primary key check (telefone_hash ~ '^[0-9a-f]{64}$'),
  convidado_em   timestamptz,  -- quando recebeu o (único) convite
  pediu_sair_em  timestamptz   -- quando disse "não quero" ou SAIR: nunca mais contatar
);

comment on table public.historico_contato is 'Quem já foi convidado ou pediu para sair (só o hash do telefone).';


-- -----------------------------------------------------------------------------
-- 3. REGRAS DE ACESSO (RLS)
-- convites: só a moderação lê, cria, edita e apaga.
--           O dono do anúncio NÃO lê a tabela: ele usa as funções ver_convite e aceitar_convite.
-- historico_contato: ninguém lê pela API. Só as funções deste arquivo mexem nela.
-- -----------------------------------------------------------------------------
alter table public.convites          enable row level security;
alter table public.historico_contato enable row level security;

create policy "convites: so moderacao le"
  on public.convites for select
  to authenticated
  using (privado.eh_moderador());

create policy "convites: so moderacao cria"
  on public.convites for insert
  to authenticated
  with check (privado.eh_moderador());

create policy "convites: so moderacao edita"
  on public.convites for update
  to authenticated
  using (privado.eh_moderador())
  with check (privado.eh_moderador());

create policy "convites: so moderacao apaga"
  on public.convites for delete
  to authenticated
  using (privado.eh_moderador());

-- historico_contato: RLS ligado e nenhuma regra = fechada para anon e authenticated.


-- -----------------------------------------------------------------------------
-- 4. FUNÇÕES DE APOIO (no schema "privado", que a API não publica)
-- -----------------------------------------------------------------------------

-- Transforma o telefone no hash que vai para o histórico.
-- Recebe "81999990000". Devolve 64 letras (sha256).
create or replace function privado.hash_telefone(p_telefone text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(extensions.digest(p_telefone, 'sha256'), 'hex');
$$;

-- Deixa o telefone só com números e sem o 55 do Brasil.
-- Recebe "+55 (81) 99999-0000". Devolve "81999990000" (ou null, se não for um telefone).
create or replace function privado.limpar_telefone(p_telefone text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g');
begin
  if v ~ '^55[0-9]{10,11}$' then
    v := substr(v, 3);
  end if;
  return case when v ~ '^[0-9]{10,11}$' then v else null end;
end;
$$;

-- Apaga os convites que ninguém respondeu em 7 dias.
-- Devolve quantos apagou. Roda todo dia (pg_cron, no fim do arquivo) e também
-- sempre que o moderador manda um convite (assim funciona mesmo sem o pg_cron).
create or replace function privado.limpar_convites_vencidos()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_apagados integer;
begin
  delete from public.convites
  where status in ('rascunho', 'convidado')
    and expira_em < now();
  get diagnostics v_apagados = row_count;
  return v_apagados;
end;
$$;

-- Apaga os dados pessoais de um convite que já foi respondido.
-- O que sobra (título, categoria, status) serve só para os números do Painel de impacto.
create or replace function privado.apagar_dados_do_convite(p_convite_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.convites
  set nome_no_grupo = null, telefone = null, texto_original = null, alerta = null,
      descricao = '', grupo = null
  where id = p_convite_id;
$$;


-- O que o histórico diz desse telefone?
-- Recebe o telefone limpo. Devolve 'pediu_sair', 'ja_convidado' ou null (nunca contatado).
-- É "security definer" porque o histórico é fechado até para o moderador.
create or replace function privado.situacao_do_telefone(p_telefone text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
           when h.pediu_sair_em is not null then 'pediu_sair'
           when h.convidado_em  is not null then 'ja_convidado'
         end
  from public.historico_contato h
  where h.telefone_hash = privado.hash_telefone(p_telefone);
$$;


-- -----------------------------------------------------------------------------
-- 5. GATILHO: REGRAS DO CONVITE
--
-- Ao importar (insert):
--   • o telefone é limpo ("+55 81 9..." vira "819...").
--   • quem pediu SAIR nem entra: a linha é cancelada (returning null).
--   • quem já tem um convite em aberto: o anúncio novo entra no MESMO convite
--     (a pessoa recebe um link só e vê todos os anúncios dela).
--   • quem já foi convidado antes: fica marcado 'ja_convidado' (o app não manda de novo).
--   • status, código, datas e o anúncio criado não podem vir do front.
-- Ao editar (update) pela API:
--   • o moderador pode corrigir o rascunho (título, preço...), mas o andamento
--     (status, código, datas, telefone) só muda pelas funções deste arquivo.
-- -----------------------------------------------------------------------------
-- (Esta função NÃO é "security definer": assim current_user mostra quem chamou.)
create or replace function privado.aplicar_regras_do_convite()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_situacao  text;
  v_aberto    public.convites%rowtype;
begin
  -- Funções deste arquivo (dono do banco) e o SQL Editor podem tudo.
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  -- EDITAR (moderador corrigindo o rascunho)
  if tg_op = 'UPDATE' then
    if new.codigo <> old.codigo
       or new.status <> old.status
       or new.telefone is distinct from old.telefone
       or new.bloqueio is distinct from old.bloqueio
       or new.convidado_em is distinct from old.convidado_em
       or new.respondido_em is distinct from old.respondido_em
       or new.anuncio_id is distinct from old.anuncio_id
       or new.expira_em <> old.expira_em
       or new.criado_por is distinct from old.criado_por
       or new.criado_em <> old.criado_em then
      raise exception 'O andamento do convite só muda pelos botões Convidar, Aceitar e Não quero.';
    end if;
    if old.status not in ('rascunho', 'convidado') then
      raise exception 'Este convite já foi respondido e não pode mais ser editado.';
    end if;
    return new;
  end if;

  -- IMPORTAR (insert): o front não escolhe o andamento
  new.telefone      := privado.limpar_telefone(new.telefone);
  new.codigo        := encode(extensions.gen_random_bytes(16), 'hex');
  new.criado_por    := (select auth.uid());
  new.status        := 'rascunho';
  new.bloqueio      := null;
  new.convidado_em  := null;
  new.respondido_em := null;
  new.anuncio_id    := null;
  new.expira_em     := now() + interval '7 days';
  new.criado_em     := now();

  if new.telefone is null then
    return new;  -- sem número: o convite é feito pelo grupo, à mão
  end if;

  v_situacao := privado.situacao_do_telefone(new.telefone);

  -- Pediu SAIR: nem entra na fila.
  if v_situacao = 'pediu_sair' then
    return null;
  end if;

  -- Já tem convite em aberto: entra junto, com o mesmo prazo.
  select * into v_aberto
  from public.convites
  where telefone = new.telefone
    and status = 'convidado'
    and expira_em > now()
  order by convidado_em desc
  limit 1;

  if found then
    new.status       := 'convidado';
    new.convidado_em := v_aberto.convidado_em;
    new.expira_em    := v_aberto.expira_em;
    return new;
  end if;

  -- Já foi convidado antes (e o convite acabou): não convida de novo.
  if v_situacao = 'ja_convidado' then
    new.bloqueio := 'ja_convidado';
  end if;

  return new;
end;
$$;

create trigger convites_regras
  before insert or update on public.convites
  for each row execute function privado.aplicar_regras_do_convite();


-- -----------------------------------------------------------------------------
-- 6. FUNÇÕES QUE O APP CHAMA (supabase.rpc('nome', { ... }))
-- Todas são "security definer": rodam com a permissão do dono do banco, então
-- cada uma confere, logo no começo, QUEM está chamando.
-- -----------------------------------------------------------------------------

-- 6.1 MODERADOR: "Convidar"
-- Recebe o id do convite. Devolve o código do link.
-- O app monta o link do WhatsApp com o código (src/utils/montarLinkWhatsApp.js).
-- Barra: quem não é moderador, convite já mandado, pessoa já convidada, pessoa que pediu SAIR.
create or replace function public.convite_marcar_enviado(p_convite_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_convite    public.convites%rowtype;
  v_historico  public.historico_contato%rowtype;
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC manda convites.';
  end if;

  perform privado.limpar_convites_vencidos();

  select * into v_convite from public.convites where id = p_convite_id for update;
  if not found then
    raise exception 'Convite não encontrado (ele pode ter vencido).';
  end if;
  if v_convite.status = 'recusado' then
    raise exception 'Esta pessoa disse que não quer receber convites.';
  elsif v_convite.status = 'aceito' then
    raise exception 'Este convite já foi aceito.';
  elsif v_convite.status <> 'rascunho' then
    raise exception 'Este convite já foi mandado.';
  end if;

  -- Sem telefone: o moderador convida pelo grupo; aqui só marcamos como mandado.
  if v_convite.telefone is null then
    update public.convites
    set status = 'convidado', convidado_em = now(), expira_em = now() + interval '7 days'
    where id = v_convite.id;
    return v_convite.codigo;
  end if;

  select * into v_historico
  from public.historico_contato
  where telefone_hash = privado.hash_telefone(v_convite.telefone);

  if v_historico.pediu_sair_em is not null then
    raise exception 'Esta pessoa pediu para não ser contatada.';
  end if;
  if v_historico.convidado_em is not null then
    raise exception 'Esta pessoa já recebeu um convite. O ISAC não manda convite duas vezes.';
  end if;

  -- Anota no histórico (só o hash)
  insert into public.historico_contato (telefone_hash, convidado_em)
  values (privado.hash_telefone(v_convite.telefone), now())
  on conflict (telefone_hash) do update set convidado_em = excluded.convidado_em;

  -- Todos os rascunhos dessa pessoa vão no mesmo convite (um link, uma mensagem)
  update public.convites
  set status = 'convidado', convidado_em = now(), expira_em = now() + interval '7 days', bloqueio = null
  where telefone = v_convite.telefone
    and status = 'rascunho';

  return v_convite.codigo;
end;
$$;


-- 6.2 QUALQUER PESSOA COM O LINK: ver o convite
-- Recebe o código. Devolve um JSON com os anúncios do convite, ou null se o
-- link não vale (errado, vencido ou já respondido).
-- Nunca devolve o nome, o telefone ou o texto original: só o final do telefone
-- ("••••0000"), para a pessoa saber com qual número entrar.
create or replace function public.ver_convite(p_codigo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_convite  public.convites%rowtype;
begin
  if p_codigo is null or p_codigo !~ '^[0-9a-f]{32}$' then
    return null;
  end if;

  select * into v_convite
  from public.convites
  where codigo = p_codigo
    and status = 'convidado'
    and expira_em > now();
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'grupo', v_convite.grupo,
    'telefone_final', case when v_convite.telefone is null then null
                           else '••••' || right(v_convite.telefone, 4) end,
    'expira_em', v_convite.expira_em,
    'anuncios', (
      select jsonb_agg(jsonb_build_object(
               'titulo', c.titulo,
               'descricao', c.descricao,
               'categoria', cat.nome,
               'preco', c.preco,
               'tipo_preco', c.tipo_preco,
               'bairro', c.bairro
             ) order by c.criado_em)
      from public.convites c
      join public.categorias cat on cat.id = c.categoria_id
      where c.status = 'convidado'
        and c.expira_em > now()
        and (c.id = v_convite.id
             or (v_convite.telefone is not null and c.telefone = v_convite.telefone))
    )
  );
end;
$$;


-- 6.3 O DONO, LOGADO: "Publicar meus anúncios"
-- Recebe o código, o aceite ("o anúncio é de minha responsabilidade") e o bairro
-- (só é usado quando a IA não achou o bairro e o perfil também não tem).
-- Devolve a lista de ids dos anúncios criados. Eles nascem "pendente" (RN01):
-- o gatilho do 002 garante isso, porque quem cria é a própria pessoa.
create or replace function public.aceitar_convite(p_codigo text, p_aceitou boolean, p_bairro text default null)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario   uuid := (select auth.uid());
  v_telefone  text;
  v_bairro    text;
  v_convite   public.convites%rowtype;
  v_item      public.convites%rowtype;
  v_anuncio   uuid;
  v_ids       uuid[] := '{}';
begin
  if v_usuario is null then
    raise exception 'Entre na sua conta para aceitar o convite.';
  end if;
  if p_aceitou is not true then
    raise exception 'Para publicar, confirme que o anúncio é de sua responsabilidade.';
  end if;

  select * into v_convite
  from public.convites
  where codigo = p_codigo
    and status = 'convidado'
    and expira_em > now()
  for update;
  if not found then
    raise exception 'Este convite não vale mais (venceu ou já foi respondido).';
  end if;

  select pp.telefone, p.bairro into v_telefone, v_bairro
  from public.perfis_privados pp
  join public.perfis p on p.id = pp.id
  where pp.id = v_usuario;

  -- Só o dono do telefone aceita
  if v_convite.telefone is not null and v_convite.telefone <> v_telefone then
    raise exception 'Este convite é para o telefone terminado em %. Entre com esse número.', right(v_convite.telefone, 4);
  end if;

  for v_item in
    select * from public.convites
    where status = 'convidado'
      and expira_em > now()
      and (id = v_convite.id or (v_convite.telefone is not null and telefone = v_convite.telefone))
    order by criado_em
    for update
  loop
    -- O anúncio é criado em nome da pessoa: o WhatsApp é o dela, confirmado no login
    insert into public.anuncios (autor_id, categoria_id, titulo, descricao, preco, tipo_preco,
                                 whatsapp, bairro, origem)
    values (v_usuario, v_item.categoria_id, v_item.titulo, v_item.descricao, v_item.preco, v_item.tipo_preco,
            '55' || v_telefone,
            coalesce(nullif(trim(v_item.bairro), ''), nullif(trim(p_bairro), ''), v_bairro, 'Cabo de Santo Agostinho'),
            'importado')
    returning id into v_anuncio;

    if v_item.texto_original is not null then
      insert into public.anuncio_texto_original (anuncio_id, texto_original)
      values (v_anuncio, v_item.texto_original);
    end if;
    if v_item.alerta is not null then
      insert into public.anuncio_alerta_ia (anuncio_id, alerta)
      values (v_anuncio, v_item.alerta);
    end if;

    update public.convites
    set status = 'aceito', respondido_em = now(), anuncio_id = v_anuncio
    where id = v_item.id;
    perform privado.apagar_dados_do_convite(v_item.id);

    v_ids := v_ids || v_anuncio;
  end loop;

  return v_ids;
end;
$$;


-- 6.4 QUALQUER PESSOA COM O LINK: "Não quero"
-- Recebe o código. Recusa todos os anúncios do convite, apaga os dados e põe o
-- telefone na lista de não contatar. Não dá erro se o link já não valer
-- (assim ninguém descobre se um código existe).
create or replace function public.recusar_convite(p_codigo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_convite  public.convites%rowtype;
  v_item     public.convites%rowtype;
begin
  select * into v_convite
  from public.convites
  where codigo = p_codigo
    and status in ('rascunho', 'convidado')
  for update;
  if not found then
    return;
  end if;

  if v_convite.telefone is not null then
    insert into public.historico_contato (telefone_hash, pediu_sair_em)
    values (privado.hash_telefone(v_convite.telefone), now())
    on conflict (telefone_hash) do update set pediu_sair_em = excluded.pediu_sair_em;
  end if;

  for v_item in
    select * from public.convites
    where status in ('rascunho', 'convidado')
      and (id = v_convite.id or (v_convite.telefone is not null and telefone = v_convite.telefone))
  loop
    update public.convites set status = 'recusado', respondido_em = now() where id = v_item.id;
    perform privado.apagar_dados_do_convite(v_item.id);
  end loop;
end;
$$;


-- 6.5 MODERADOR: a pessoa respondeu "SAIR" no WhatsApp do ISAC
-- Recebe o telefone (do jeito que estiver: "+55 81 9..."). Põe na lista de não
-- contatar e recusa os convites em aberto desse número.
create or replace function public.registrar_nao_contatar(p_telefone text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_telefone  text := privado.limpar_telefone(p_telefone);
  v_item      public.convites%rowtype;
begin
  if not privado.eh_moderador() then
    raise exception 'Só a equipe do ISAC registra pedidos de SAIR.';
  end if;
  if v_telefone is null then
    raise exception 'Telefone inválido. Use o número com DDD.';
  end if;

  insert into public.historico_contato (telefone_hash, pediu_sair_em)
  values (privado.hash_telefone(v_telefone), now())
  on conflict (telefone_hash) do update set pediu_sair_em = excluded.pediu_sair_em;

  for v_item in
    select * from public.convites where telefone = v_telefone and status in ('rascunho', 'convidado')
  loop
    update public.convites set status = 'recusado', respondido_em = now() where id = v_item.id;
    perform privado.apagar_dados_do_convite(v_item.id);
  end loop;
end;
$$;


-- -----------------------------------------------------------------------------
-- 7. QUEM PODE CHAMAR CADA FUNÇÃO
-- O Supabase libera toda função nova para todo mundo; aqui fechamos e abrimos só o necessário.
-- -----------------------------------------------------------------------------
revoke execute on function privado.hash_telefone(text)             from public, anon, authenticated;
revoke execute on function privado.limpar_telefone(text)           from public, anon;
revoke execute on function privado.limpar_convites_vencidos()      from public, anon, authenticated;
revoke execute on function privado.apagar_dados_do_convite(uuid)   from public, anon, authenticated;
revoke execute on function privado.aplicar_regras_do_convite()     from public, anon, authenticated;
revoke execute on function privado.situacao_do_telefone(text)      from public, anon;
-- O gatilho roda como o moderador (authenticated) e usa estas duas. O schema "privado"
-- não é publicado pela API, então ninguém as chama por /rpc/.
grant execute on function privado.limpar_telefone(text)      to authenticated;
grant execute on function privado.situacao_do_telefone(text) to authenticated;

revoke execute on function public.convite_marcar_enviado(uuid)              from public, anon, authenticated;
revoke execute on function public.ver_convite(text)                         from public, anon, authenticated;
revoke execute on function public.aceitar_convite(text, boolean, text)      from public, anon, authenticated;
revoke execute on function public.recusar_convite(text)                     from public, anon, authenticated;
revoke execute on function public.registrar_nao_contatar(text)              from public, anon, authenticated;

grant execute on function public.ver_convite(text)                    to anon, authenticated;  -- abrir o link
grant execute on function public.recusar_convite(text)                to anon, authenticated;  -- "Não quero" sem precisar entrar
grant execute on function public.aceitar_convite(text, boolean, text) to authenticated;        -- precisa estar logado
grant execute on function public.convite_marcar_enviado(uuid)         to authenticated;        -- confere se é moderador
grant execute on function public.registrar_nao_contatar(text)         to authenticated;        -- confere se é moderador


-- -----------------------------------------------------------------------------
-- 8. LIMPEZA AUTOMÁTICA TODO DIA (3h da manhã no Recife = 6h UTC)
-- Usa o pg_cron (agendador do Supabase). Se ele não estiver ligado no projeto,
-- este bloco só avisa e segue: a limpeza continua acontecendo a cada "Convidar".
-- Para ligar: Supabase → Database → Extensions → pg_cron → Enable, e rode este bloco de novo.
-- -----------------------------------------------------------------------------
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('limpar-convites-vencidos', '0 6 * * *', 'select privado.limpar_convites_vencidos()');
exception when others then
  raise notice 'pg_cron indisponível (%). A limpeza roda a cada convite mandado.', sqlerrm;
end;
$$;
