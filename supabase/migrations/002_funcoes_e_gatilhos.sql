-- =============================================================================
-- 002 · FUNÇÕES E GATILHOS
-- Regras que o banco aplica sozinho, sem depender do front-end.
--
-- Para estudar:
--   function           → um pedaço de código guardado no banco
--   trigger (gatilho)  → chama uma função automaticamente quando algo acontece
--                        (antes ou depois de um insert, update ou delete)
--   new / old          → a linha como vai ficar / como era antes
--   security definer   → a função roda com a permissão de quem a criou (o dono do banco),
--                        e não de quem chamou. Usamos só onde é preciso, sempre com
--                        "set search_path = ''" para ninguém trocar as tabelas por outras.
--   auth.uid()         → o id de quem está logado (null = visitante ou o próprio sistema)
-- =============================================================================


-- -----------------------------------------------------------------------------
-- FUNÇÕES DE APOIO (usadas pelas regras de segurança do arquivo 003)
-- -----------------------------------------------------------------------------

-- Quem está logado é moderador?
-- Devolve true ou false. Visitante sempre recebe false.
create or replace function public.eh_moderador()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perfis_privados
    where id = (select auth.uid())
      and papel = 'moderador'
  );
$$;

-- Quem está logado está suspenso agora? (RN10)
create or replace function public.esta_suspenso()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perfis_privados
    where id = (select auth.uid())
      and suspenso_ate > now()
  );
$$;

-- Quem está logado é o dono deste anúncio?
-- Usada pelas tabelas "filhas" (fotos e texto original).
create or replace function public.eh_dono_do_anuncio(p_anuncio_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.anuncios
    where id = p_anuncio_id
      and autor_id = (select auth.uid())
  );
$$;

-- "É o sistema?" = ninguém logado fazendo a ação.
-- Acontece no SQL Editor, no seed e nas Edge Functions com a chave de servidor.
create or replace function public.eh_sistema()
returns boolean
language sql
stable
set search_path = ''
as $$
  select (select auth.uid()) is null;
$$;


-- -----------------------------------------------------------------------------
-- GATILHO: ATUALIZAR A DATA "atualizado_em"
-- Toda vez que uma linha muda, grava a hora da mudança.
-- -----------------------------------------------------------------------------
create or replace function public.marcar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger anuncios_atualizado_em
  before update on public.anuncios
  for each row execute function public.marcar_atualizado_em();

create trigger perfis_privados_atualizado_em
  before update on public.perfis_privados
  for each row execute function public.marcar_atualizado_em();

create trigger pedidos_selo_atualizado_em
  before update on public.pedidos_selo
  for each row execute function public.marcar_atualizado_em();


-- -----------------------------------------------------------------------------
-- GATILHO: CRIAR O PERFIL NO CADASTRO
-- Quando alguém se cadastra (nova linha em auth.users), cria perfis + perfis_privados.
--
-- O front manda estes dados no cadastro (supabase.auth.signUp, em options.data):
--   nome, bairro, aceitou_termos (true) e versao_termos ('1.0')
--
-- Segurança:
--   • O telefone vem do e-mail técnico (81999999999@tel.isacconecta.app), e não
--     do que o front mandar. Assim ninguém cadastra o telefone de outra pessoa.
--   • O papel é sempre 'morador'. Mandar papel = 'moderador' no cadastro não adianta.
--   • Sem aceitar os Termos, o cadastro é recusado (RN11).
-- -----------------------------------------------------------------------------
create or replace function public.criar_perfil_no_cadastro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dados     jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_telefone  text  := split_part(new.email, '@', 1);
  v_nome      text  := trim(coalesce(v_dados ->> 'nome', ''));
begin
  -- 1. O e-mail precisa ser o técnico, feito a partir do telefone.
  if new.email is null
     or split_part(new.email, '@', 2) <> 'tel.isacconecta.app'
     or v_telefone !~ '^[0-9]{10,11}$' then
    raise exception 'Cadastro inválido: use o telefone com DDD, só números.';
  end if;

  -- 2. Aceite dos Termos é obrigatório.
  if coalesce((v_dados ->> 'aceitou_termos')::boolean, false) is not true then
    raise exception 'Cadastro inválido: é preciso aceitar os Termos de uso.';
  end if;

  -- 3. Sem nome, usa "Vizinho" + final do telefone (dá para trocar depois no Perfil).
  if char_length(v_nome) < 2 then
    v_nome := 'Vizinho ' || right(v_telefone, 4);
  end if;

  insert into public.perfis (id, nome, bairro)
  values (new.id, left(v_nome, 40), left(nullif(trim(v_dados ->> 'bairro'), ''), 60));

  insert into public.perfis_privados (id, telefone, aceitou_termos_em, versao_termos)
  values (new.id, v_telefone, now(), coalesce(nullif(v_dados ->> 'versao_termos', ''), '1.0'));

  return new;
end;
$$;

create trigger ao_cadastrar_criar_perfil
  after insert on auth.users
  for each row execute function public.criar_perfil_no_cadastro();


-- -----------------------------------------------------------------------------
-- GATILHO: PROTEGER O PERFIL PÚBLICO
-- O dono troca o nome e o bairro. O selo "verificado" só a moderação (ou o sistema) muda.
-- -----------------------------------------------------------------------------
create or replace function public.proteger_perfil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.eh_sistema() or public.eh_moderador() then
    return new;
  end if;

  if new.id <> old.id or new.verificado <> old.verificado or new.criado_em <> old.criado_em then
    raise exception 'Você só pode alterar o seu nome e o seu bairro.';
  end if;

  return new;
end;
$$;

create trigger perfis_proteger
  before update on public.perfis
  for each row execute function public.proteger_perfil();


-- -----------------------------------------------------------------------------
-- GATILHO: REGRAS DO ANÚNCIO (RN01, RN02, RN10)
--
-- Ao criar (morador):
--   • sempre nasce "pendente", sem destaque e sem mensagem de moderação.
--   • usuário suspenso não publica.
-- Ao editar (dono):
--   • editou o conteúdo → volta para "pendente" (vai para a moderação de novo).
--   • pode "encerrar" a qualquer momento.
--   • não edita anúncio "recusado" nem "encerrado".
--   • não troca o autor nem as mensagens e o destaque da moderação.
--   • suspenso não edita (mas pode encerrar).
-- Moderação e sistema: podem tudo.
-- -----------------------------------------------------------------------------
create or replace function public.aplicar_regras_do_anuncio()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.eh_sistema() or public.eh_moderador() then
    return new;
  end if;

  -- CRIAR
  if tg_op = 'INSERT' then
    if public.esta_suspenso() then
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

  if public.esta_suspenso() then
    raise exception 'Sua conta está suspensa e não pode editar agora.';
  end if;

  -- Qualquer outra edição volta para a fila da moderação (RN01).
  new.status := 'pendente';
  return new;
end;
$$;

create trigger anuncios_regras
  before insert or update on public.anuncios
  for each row execute function public.aplicar_regras_do_anuncio();


-- -----------------------------------------------------------------------------
-- GATILHO: 3 DENÚNCIAS ABERTAS TIRAM O ANÚNCIO DO AR (RN09)
-- O anúncio volta para "pendente" (sai da vitrine) e a ação fica no histórico.
-- -----------------------------------------------------------------------------
create or replace function public.retirar_por_denuncias()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_abertas integer;
begin
  select count(*) into v_abertas
  from public.denuncias
  where anuncio_id = new.anuncio_id
    and status = 'aberta';

  if v_abertas >= 3 then
    update public.anuncios
    set status = 'pendente'
    where id = new.anuncio_id
      and status = 'ativo';

    if found then
      insert into public.moderacao_log (anuncio_id, moderador_id, acao, motivo)
      values (new.anuncio_id, null, 'retirar', 'Automático: 3 denúncias abertas (RN09)');
    end if;
  end if;

  return new;
end;
$$;

create trigger denuncias_rn09
  after insert on public.denuncias
  for each row execute function public.retirar_por_denuncias();


-- -----------------------------------------------------------------------------
-- GATILHO: SELO APROVADO → PERFIL VERIFICADO (RN07)
-- -----------------------------------------------------------------------------
create or replace function public.aplicar_decisao_do_selo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'aprovado' and old.status <> 'aprovado' then
    update public.perfis set verificado = true where id = new.perfil_id;
    update public.perfis_privados set papel = 'comercio'
      where id = new.perfil_id and papel = 'morador';
  end if;
  return new;
end;
$$;

create trigger pedidos_selo_decisao
  after update on public.pedidos_selo
  for each row execute function public.aplicar_decisao_do_selo();


-- -----------------------------------------------------------------------------
-- GATILHO: DESTAQUE APROVADO → ANÚNCIO EM DESTAQUE (RN06)
-- Copia a data de fim para anuncios.destaque_ate, que a vitrine consegue ler.
-- (Os valores e o comprovante continuam privados em "destaques".)
-- -----------------------------------------------------------------------------
create or replace function public.aplicar_destaque()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'ativo' then
    update public.anuncios set destaque_ate = new.fim where id = new.anuncio_id;
  elsif old.status = 'ativo' then
    update public.anuncios set destaque_ate = null where id = new.anuncio_id;
  end if;
  return new;
end;
$$;

create trigger destaques_aplicar
  after insert or update of status, fim on public.destaques
  for each row execute function public.aplicar_destaque();


-- -----------------------------------------------------------------------------
-- QUEM PODE CHAMAR AS FUNÇÕES
-- Funções de gatilho não devem ser chamadas direto pela API.
-- As de apoio (eh_moderador etc.) precisam ficar liberadas, porque as regras usam.
-- -----------------------------------------------------------------------------
revoke execute on function public.criar_perfil_no_cadastro() from public, anon, authenticated;
revoke execute on function public.retirar_por_denuncias()    from public, anon, authenticated;
revoke execute on function public.aplicar_decisao_do_selo()  from public, anon, authenticated;
revoke execute on function public.aplicar_destaque()         from public, anon, authenticated;
