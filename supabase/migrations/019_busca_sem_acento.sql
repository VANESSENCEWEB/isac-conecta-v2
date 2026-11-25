-- =============================================================================
-- 019 · BUSCA QUE NÃO LIGA PARA ACENTO ("fogao" acha "Fogão")
--
-- O problema:
--   A busca da vitrine usa "ilike" no título e na descrição. O "ilike" ignora
--   maiúscula e minúscula, mas NÃO ignora acento: quem digita "fogao" não
--   encontra "Fogão 4 bocas". No celular, muita gente digita sem acento.
--
-- A solução:
--   • ativa a extensão "unaccent" (já vem no Supabase);
--   • cria a função privado.sem_acento(texto): tira os acentos e põe em minúsculas;
--   • cria a coluna anuncios.busca_texto, que o banco preenche SOZINHO
--     (título + descrição, sem acento, em minúsculas). Não precisa mexer em
--     nenhum código que grava anúncio;
--   • cria um índice para a busca continuar rápida.
--
-- O front passa a procurar nessa coluna (src/services/anuncios.js), com o texto
-- digitado também sem acento.
--
-- Segurança:
--   • a coluna é só uma cópia do texto que JÁ é público quando o anúncio está no ar;
--   • quem vê o anúncio continua sendo decidido pelo RLS (003): anúncio pendente,
--     recusado ou de outra pessoa continua invisível, buscando ou não;
--   • a função não lê nada do banco: só recebe um texto e devolve outro.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- Ordem: depois do 018. Testes: supabase/testes/busca_sem_acento_testes.sql
-- =============================================================================


-- No Supabase as extensões ficam no schema "extensions" (igual ao pg_trgm do 001).
create extension if not exists unaccent with schema extensions;


-- -----------------------------------------------------------------------------
-- 1. Tira acentos e deixa em minúsculas
-- Recebe um texto (ou nulo). Devolve o texto sem acento e em minúsculas ('' se nulo).
-- É "immutable" (promete dar sempre a mesma resposta para o mesmo texto): só assim
-- o banco deixa usar a função numa coluna gerada e num índice.
-- Fica no schema privado, fora da API. Não revogamos o "execute": o banco precisa
-- chamá-la quando QUALQUER pessoa publica ou edita um anúncio, e ela não expõe nada.
-- -----------------------------------------------------------------------------
create or replace function privado.sem_acento(p_texto text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(p_texto, '')));
$$;


-- -----------------------------------------------------------------------------
-- 2. A coluna da busca (o banco preenche e atualiza sozinho)
-- Junta título e descrição. Mudou o título? A coluna muda junto.
-- -----------------------------------------------------------------------------
alter table public.anuncios
  add column if not exists busca_texto text
  generated always as (privado.sem_acento(titulo || ' ' || descricao)) stored;

comment on column public.anuncios.busca_texto is
  'Título + descrição sem acento e em minúsculas, só para a busca. O banco preenche sozinho.';


-- -----------------------------------------------------------------------------
-- 3. Índice para a busca por pedaço de palavra continuar rápida
-- -----------------------------------------------------------------------------
create index if not exists anuncios_busca_texto_idx
  on public.anuncios using gin (busca_texto extensions.gin_trgm_ops);
