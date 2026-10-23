-- =============================================================================
-- SEED · DADOS DA DEMO
-- Os mesmos anúncios da Vitrine com dados falsos (src/dados/anunciosFalsos.js),
-- agora dentro do banco. Rode DEPOIS das 3 migrations.
--
-- Pode rodar mais de uma vez: "on conflict do nothing" pula o que já existe.
--
-- Segurança:
--   • Todas as contas da demo nascem com uma senha ALEATÓRIA que ninguém sabe.
--     Ninguém consegue entrar com elas até você definir uma senha (veja o GUIA).
--   • Telefones e WhatsApps são falsos (81 9000-xxxx e 55 81 99900-1xxx).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. CATEGORIAS (RN08)
-- -----------------------------------------------------------------------------
insert into public.categorias (id, slug, nome, ordem) overriding system value values
  (1, 'produtos',    'Produtos',    1),
  (2, 'servicos',    'Serviços',    2),
  (3, 'imoveis',     'Imóveis',     3),
  (4, 'vagas',       'Vagas',       4),
  (5, 'eventos',     'Eventos',     5),
  (6, 'comunitario', 'Comunitário', 6)
on conflict (id) do nothing;

-- Acerta o contador para a próxima categoria criada pelo app ser a 7.
do $$
begin
  perform setval(pg_get_serial_sequence('public.categorias', 'id'), (select max(id) from public.categorias));
end;
$$;


-- -----------------------------------------------------------------------------
-- 2. CONTAS DA DEMO
-- Função temporária: cria a conta em auth.users (o gatilho do 002 cria o perfil).
-- No fim do arquivo ela é apagada.
-- -----------------------------------------------------------------------------
create or replace function pg_temp.criar_conta_demo(p_id uuid, p_telefone text, p_nome text, p_bairro text)
returns void
language plpgsql
as $$
declare
  v_email text := p_telefone || '@tel.isacconecta.app';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')),  -- senha aleatória
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('nome', p_nome, 'bairro', p_bairro, 'aceitou_termos', true, 'versao_termos', '1.0'),
    now(), now(), '', '', '', ''
  ) on conflict (id) do nothing;

  -- "Identidade" de e-mail: o login do Supabase precisa dela.
  insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
  values (p_id::text, p_id, jsonb_build_object('sub', p_id::text, 'email', v_email), 'email', now(), now())
  on conflict (provider_id, provider) do nothing;
end;
$$;

-- id fixo = dá para achar cada conta fácil nos testes
do $$
begin
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000001', '81900000001', 'Equipe ISAC',         'Enseada dos Corais');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000002', '81900000002', 'Maria',               'Vila Social');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000003', '81900000003', 'Ana',                 'Enseada dos Corais');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000004', '81900000004', 'Lúcia',               'Vila Social');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000005', '81900000005', 'Pedro',               'Gaibu');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000006', '81900000006', 'João',                'Paiva');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000007', '81900000007', 'Carlos',              'Suape');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000008', '81900000008', 'Coletivo Enseada',    'Praça das Palmeiras');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000009', '81900000009', 'Grupo da praia',      'Gaibu');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000010', '81900000010', 'Refrigeração Gaibu',  'Gaibu');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000011', '81900000011', 'Restaurante do Cabo', 'Centro do Cabo');
  perform pg_temp.criar_conta_demo('00000000-0000-4000-a000-000000000012', '81900000012', 'Vendedor novo',       'Cabo de Santo Agostinho');
end;
$$;

-- Papéis: 1 moderador e 2 comércios verificados.
update public.perfis_privados set papel = 'moderador' where id = '00000000-0000-4000-a000-000000000001';
update public.perfis_privados set papel = 'comercio'
  where id in ('00000000-0000-4000-a000-000000000010', '00000000-0000-4000-a000-000000000011');
update public.perfis set verificado = true
  where id in ('00000000-0000-4000-a000-000000000010', '00000000-0000-4000-a000-000000000011');


-- -----------------------------------------------------------------------------
-- 3. ANÚNCIOS ATIVOS (os mesmos da Vitrine)
-- "criado_em" no passado para a ordem "Mais recentes" ficar igual à do front.
-- -----------------------------------------------------------------------------
insert into public.anuncios
  (id, autor_id, categoria_id, titulo, descricao, preco, tipo_preco, whatsapp, bairro, origem, grupo_duplicado, status, detalhes, criado_em)
values
  ('10000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000002', 1,
   'Fogão 4 bocas seminovo', 'Fogão 4 bocas em bom estado, tudo funcionando. Retirar no local.',
   250, 'valor', '5581999001001', 'Vila Social', 'importado', '20000000-0000-4000-a000-000000000001', 'ativo',
   '[{"rotulo":"Condição","valor":"Seminovo"},{"rotulo":"Entrega","valor":"Retirar no local"}]', now() - interval '2 hours'),

  ('10000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000010', 2,
   'Conserto de geladeira e máquina', 'Conserto de geladeira, freezer e máquina de lavar. Atendo em casa, com orçamento sem compromisso e garantia de 90 dias no serviço.',
   null, 'a_combinar', '5581999001002', 'Gaibu', 'colado', null, 'ativo',
   '[{"rotulo":"Atendimento","valor":"Seg a sáb, 8h às 18h"},{"rotulo":"Região","valor":"Gaibu, Enseada e Itapuama"}]', now() - interval '4 hours'),

  ('10000000-0000-4000-a000-000000000003', '00000000-0000-4000-a000-000000000011', 4,
   'Auxiliar de cozinha', 'Vaga para auxiliar de cozinha no Centro do Cabo. Experiência ajuda, mas não é obrigatória.',
   null, 'salario', '5581999001003', 'Centro do Cabo', 'colado', null, 'ativo',
   '[{"rotulo":"Turno","valor":"Almoço"}]', now() - interval '26 hours'),

  ('10000000-0000-4000-a000-000000000004', '00000000-0000-4000-a000-000000000008', 5,
   'Feira de trocas da Enseada', 'Feira de trocas na Praça das Palmeiras. Leve o que não usa mais e troque com a vizinhança.',
   0, 'gratis', '5581999001004', 'Praça das Palmeiras', 'colado', null, 'ativo',
   '[{"rotulo":"Quando","valor":"Sábado, de manhã"}]', now() - interval '30 hours'),

  ('10000000-0000-4000-a000-000000000005', '00000000-0000-4000-a000-000000000003', 3,
   'Apartamento com varanda para o mar', 'Apartamento com varanda para o mar, na Enseada dos Corais.',
   280, 'diaria', '5581999001005', 'Enseada dos Corais', 'colado', null, 'ativo',
   '[]', now() - interval '5 hours'),

  ('10000000-0000-4000-a000-000000000006', '00000000-0000-4000-a000-000000000004', 2,
   'Babá com experiência e referências', 'Babá com experiência e referências no bairro.',
   80, 'diaria', '5581999001006', 'Vila Social', 'colado', null, 'ativo',
   '[]', now() - interval '6 hours'),

  ('10000000-0000-4000-a000-000000000007', '00000000-0000-4000-a000-000000000009', 6,
   'Mutirão de limpeza em Gaibu', 'Mutirão de limpeza da praia. Traga luvas e sacos; a água é por conta do grupo.',
   0, 'gratis', '5581999001007', 'Gaibu', 'colado', null, 'ativo',
   '[]', now() - interval '8 hours'),

  ('10000000-0000-4000-a000-000000000008', '00000000-0000-4000-a000-000000000005', 1,
   'Bicicleta aro 26', 'Bicicleta aro 26 revisada, pneus novos.',
   180, 'valor', '5581999001008', 'Gaibu', 'importado', null, 'ativo',
   '[]', now() - interval '10 hours'),

  ('10000000-0000-4000-a000-000000000009', '00000000-0000-4000-a000-000000000006', 2,
   'Reforço de matemática', 'Aulas de reforço de matemática para o ensino fundamental.',
   40, 'valor', '5581999001009', 'Paiva', 'colado', null, 'ativo',
   '[]', now() - interval '12 hours'),

  ('10000000-0000-4000-a000-000000000010', '00000000-0000-4000-a000-000000000007', 3,
   'Kitnet mobiliada em Suape', 'Kitnet mobiliada, água inclusa.',
   700, 'valor', '5581999001010', 'Suape', 'colado', null, 'ativo',
   '[]', now() - interval '20 hours')
on conflict (id) do nothing;


-- Fotos dos anúncios ativos. São arquivos da pasta public/fotos do próprio site
-- (o caminho começa com "/"). Os outros anúncios ficam com o ícone da categoria.
insert into public.anuncio_fotos (anuncio_id, caminho, ordem) values
  ('10000000-0000-4000-a000-000000000001', '/fotos/fogao.jpg',       0),
  ('10000000-0000-4000-a000-000000000002', '/fotos/geladeira.jpg',   0),
  ('10000000-0000-4000-a000-000000000003', '/fotos/vaga.jpg',        0),
  ('10000000-0000-4000-a000-000000000004', '/fotos/feira.jpg',       0),
  ('10000000-0000-4000-a000-000000000005', '/fotos/apartamento.jpg', 0),
  ('10000000-0000-4000-a000-000000000006', '/fotos/baba.jpg',        0)
on conflict (anuncio_id, ordem) do nothing;


-- -----------------------------------------------------------------------------
-- 4. ANÚNCIOS PENDENTES (para a fila da moderação)
-- -----------------------------------------------------------------------------
insert into public.anuncios
  (id, autor_id, categoria_id, titulo, descricao, preco, tipo_preco, whatsapp, bairro, origem, grupo_duplicado, status)
values
  -- Repetido do fogão (mesmo grupo_duplicado): RN04
  ('10000000-0000-4000-a000-000000000011', '00000000-0000-4000-a000-000000000002', 1,
   'Fogão 4 bocas seminovo', 'Fogão 4 bocas, ainda disponível.',
   250, 'valor', '5581999001001', 'Vila Social', 'importado', '20000000-0000-4000-a000-000000000001', 'pendente'),

  -- Possível golpe: preço muito abaixo do normal e Pix adiantado
  ('10000000-0000-4000-a000-000000000012', '00000000-0000-4000-a000-000000000012', 1,
   'iPhone 15 lacrado', 'iPhone 15 lacrado, últimas unidades. Pagamento só por Pix adiantado.',
   900, 'valor', '5581999001012', 'Cabo de Santo Agostinho', 'importado', null, 'pendente'),

  ('10000000-0000-4000-a000-000000000013', '00000000-0000-4000-a000-000000000004', 1,
   'Cesta de café da manhã', 'Cestas de café da manhã sob encomenda, com entrega no bairro.',
   60, 'valor', '5581999001006', 'Vila Social', 'colado', null, 'pendente')
on conflict (id) do nothing;

-- O texto que a pessoa colou (só dono e moderação veem)
insert into public.anuncio_texto_original (anuncio_id, texto_original) values
  ('10000000-0000-4000-a000-000000000001', 'Vendo fogão 4 bocas seminovo 250 zap 9 9900-1001'),
  ('10000000-0000-4000-a000-000000000011', 'fogão 4 bocas 250 ainda disponível'),
  ('10000000-0000-4000-a000-000000000012', 'iPhone 15 lacrado R$ 900, só Pix adiantado, últimas unidades')
on conflict (anuncio_id) do nothing;

-- O alerta da IA (só a moderação vê)
insert into public.anuncio_alerta_ia (anuncio_id, alerta) values
  ('10000000-0000-4000-a000-000000000012', 'Preço muito abaixo do normal e pagamento adiantado: padrão comum de golpe.')
on conflict (anuncio_id) do nothing;


-- -----------------------------------------------------------------------------
-- 5. DESTAQUES ATIVOS (apartamento e babá aparecem em "Em destaque")
-- O gatilho do 002 copia o "fim" para anuncios.destaque_ate.
-- -----------------------------------------------------------------------------
insert into public.destaques (id, anuncio_id, perfil_id, plano, valor, inicio, fim, status, codigo_comprovante, aceitou_termo_destaque_em) values
  ('30000000-0000-4000-a000-000000000001', '10000000-0000-4000-a000-000000000005', '00000000-0000-4000-a000-000000000003',
   'Semanal', 15, now() - interval '1 day', now() + interval '6 days', 'ativo', 'DEMO-0001', now() - interval '1 day'),
  ('30000000-0000-4000-a000-000000000002', '10000000-0000-4000-a000-000000000006', '00000000-0000-4000-a000-000000000004',
   'Semanal', 15, now() - interval '2 days', now() + interval '5 days', 'ativo', 'DEMO-0002', now() - interval '2 days')
on conflict (id) do nothing;


-- -----------------------------------------------------------------------------
-- 6. PEDIDOS DE SELO JÁ APROVADOS (dos dois comércios)
-- -----------------------------------------------------------------------------
insert into public.pedidos_selo (id, perfil_id, nome_comercio, endereco, status) values
  ('40000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000010', 'Refrigeração Gaibu',  'Gaibu, Cabo de Santo Agostinho', 'aprovado'),
  ('40000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000011', 'Restaurante do Cabo', 'Centro, Cabo de Santo Agostinho', 'aprovado')
on conflict (id) do nothing;


-- -----------------------------------------------------------------------------
-- 7. HISTÓRICO: a moderação aprovou os ativos
-- -----------------------------------------------------------------------------
insert into public.moderacao_log (anuncio_id, moderador_id, acao, motivo)
select a.id, '00000000-0000-4000-a000-000000000001', 'aprovar', 'Seed da demo'
from public.anuncios a
where a.status = 'ativo'
  and not exists (select 1 from public.moderacao_log l where l.anuncio_id = a.id);

drop function pg_temp.criar_conta_demo(uuid, text, text, text);
