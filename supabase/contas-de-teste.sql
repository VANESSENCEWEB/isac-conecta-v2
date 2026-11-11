-- =============================================================================
-- CONTAS DE TESTE PARA AS FOTOS DAS TELAS (npm run capturas)
--
-- Cria (ou, se já existirem, só troca a senha) de 3 contas:
--   • morador   → 81900000002 · "Maria"               (a mesma do seed, já tem anúncios)
--   • comércio  → 81900000010 · "Refrigeração Gaibu"   (comércio verificado)
--   • equipe    → 81900000001 · "Equipe ISAC"          (moderador)
-- Usa os mesmos telefones e ids do supabase/seed.sql: se você já rodou o seed,
-- as contas só ganham a senha; se não rodou, elas são criadas agora.
--
-- COMO USAR:
--   1. Supabase → SQL Editor → New query → cole este arquivo inteiro.
--   2. Troque TROQUE-ESTA-SENHA (linha "v_senha") por uma senha forte,
--      de pelo menos 12 caracteres, com letras e números.
--   3. Clique em Run. Deve aparecer "Success. No rows returned".
--   4. NÃO salve a consulta com a senha no Supabase (feche sem salvar) e
--      NUNCA faça commit deste arquivo com a senha trocada.
--   5. Coloque os telefones e a senha no .env do v2 (veja o fim deste arquivo).
--
-- SEGURANÇA: a conta "equipe" é moderadora DE VERDADE no site publicado
-- (o banco é o mesmo). Por isso a senha precisa ser forte e ficar só no .env.
-- Quando não precisar mais das fotos, rode este arquivo de novo com outra senha.
-- =============================================================================

-- Cria a conta, ou troca a senha se o telefone já tiver conta.
-- Recebe o id (usado só se for criar), o telefone, o nome, o bairro e a senha.
-- Devolve o id da conta.
create or replace function pg_temp.garantir_conta_de_teste(
  p_id uuid, p_telefone text, p_nome text, p_bairro text, p_senha text
)
returns uuid
language plpgsql
as $$
declare
  v_email text := p_telefone || '@tel.isacconecta.app';
  v_id    uuid;
begin
  select id into v_id from auth.users where email = v_email;

  if v_id is null then
    -- Conta nova. O gatilho do 002 (criar_perfil_no_cadastro) cria perfis e perfis_privados.
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', v_email,
      extensions.crypt(p_senha, extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('nome', p_nome, 'bairro', p_bairro, 'aceitou_termos', true, 'versao_termos', '1.1'),
      now(), now(), '', '', '', ''
    );

    -- "Identidade" de e-mail: o login do Supabase precisa dela.
    insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
    values (p_id::text, p_id, jsonb_build_object('sub', p_id::text, 'email', v_email), 'email', now(), now())
    on conflict (provider_id, provider) do nothing;

    return p_id;
  end if;

  -- Conta que já existia (ex.: do seed): só troca a senha e garante que pode entrar.
  update auth.users
     set encrypted_password = extensions.crypt(p_senha, extensions.gen_salt('bf')),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         updated_at = now()
   where id = v_id;

  return v_id;
end;
$$;

do $$
declare
  -- 👇 TROQUE AQUI (e não salve nem faça commit com a senha de verdade)
  v_senha    text := 'TROQUE-ESTA-SENHA';
  v_morador  uuid;
  v_comercio uuid;
  v_equipe   uuid;
begin
  -- Trava de segurança: não deixa rodar com a senha de exemplo nem com senha fraca.
  if v_senha = 'TROQUE-ESTA-SENHA' or length(v_senha) < 12
     or v_senha !~ '[A-Za-z]' or v_senha !~ '[0-9]' then
    raise exception 'Troque a senha na linha v_senha: pelo menos 12 caracteres, com letras e números.';
  end if;

  v_morador  := pg_temp.garantir_conta_de_teste('00000000-0000-4000-a000-000000000002', '81900000002', 'Maria',              'Vila Social', v_senha);
  v_comercio := pg_temp.garantir_conta_de_teste('00000000-0000-4000-a000-000000000010', '81900000010', 'Refrigeração Gaibu', 'Gaibu',       v_senha);
  v_equipe   := pg_temp.garantir_conta_de_teste('00000000-0000-4000-a000-000000000001', '81900000001', 'Equipe ISAC',        'Enseada dos Corais', v_senha);

  -- Papéis (o gatilho cria todo mundo como morador).
  update public.perfis_privados set papel = 'morador'   where id = v_morador;
  update public.perfis_privados set papel = 'comercio'  where id = v_comercio;
  update public.perfis_privados set papel = 'moderador' where id = v_equipe;

  -- O comércio de teste já aparece com o selo "Anunciante verificado".
  update public.perfis set verificado = true where id = v_comercio;

  -- Contas de teste já com o telefone confirmado (migration 017), para conseguirem publicar.
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'perfis_privados'
                and column_name = 'telefone_confirmado_em') then
    execute 'update public.perfis_privados set telefone_confirmado_em = coalesce(telefone_confirmado_em, now()) where id = any($1)'
      using array[v_morador, v_comercio, v_equipe];
  end if;
end;
$$;

-- Confere: deve mostrar as 3 contas com o papel certo (sem mostrar senha).
select pp.papel, p.nome, u.email, u.email_confirmed_at is not null as pode_entrar
  from auth.users u
  join public.perfis p on p.id = u.id
  join public.perfis_privados pp on pp.id = u.id
 where u.email in ('81900000002@tel.isacconecta.app', '81900000010@tel.isacconecta.app', '81900000001@tel.isacconecta.app')
 order by pp.papel;

-- =============================================================================
-- DEPOIS, no arquivo .env do isac-conecta-v2 (ele não vai para o GitHub):
--
--   CAPTURA_MORADOR_TELEFONE=81900000002
--   CAPTURA_MORADOR_SENHA=a-senha-que-voce-escolheu
--   CAPTURA_COMERCIO_TELEFONE=81900000010
--   CAPTURA_COMERCIO_SENHA=a-senha-que-voce-escolheu
--   CAPTURA_EQUIPE_TELEFONE=81900000001
--   CAPTURA_EQUIPE_SENHA=a-senha-que-voce-escolheu
-- =============================================================================
