-- =============================================================================
-- 013 · FOTO DE PERFIL (morador, comércio e equipe)
--
-- Para que serve:
--   1. Cria a pasta "avatares" no Storage: pública para ver, até 300 KB, só WebP ou JPEG.
--      O app já manda a foto quadrada e pequena (400 × 400, em WebP).
--   2. Cada pessoa só envia e apaga a foto dentro da própria pasta (o id da conta).
--      A equipe do ISAC pode apagar qualquer foto (foto imprópria).
--   3. perfis.foto guarda o caminho da foto. O banco confere o formato e que a pasta
--      é a da própria conta: ninguém usa a foto de outra pessoa nem uma imagem de outro site.
--   4. A foto entra direto, sem fila de moderação (decisão D23). A equipe remove uma foto
--      imprópria pela tela de Usuários.
--
-- Como rodar: Supabase → SQL Editor → cole este arquivo → Run. Depois do 012.
-- Testes: supabase/testes/foto_de_perfil_testes.sql
-- =============================================================================

alter table public.perfis
  add column if not exists foto text;

-- Formato "<id da conta>/<id da foto>.webp" e a pasta tem que ser a da própria conta.
alter table public.perfis drop constraint if exists perfis_foto_formato;
alter table public.perfis add constraint perfis_foto_formato check (
  foto is null
  or (foto ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg)$' and split_part(foto, '/', 1) = id::text)
);


-- -----------------------------------------------------------------------------
-- 1. A pasta "avatares": pública para ver (aparece no perfil e no anúncio do comércio)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 307200, array['image/webp', 'image/jpeg'])
on conflict (id) do update
set public             = excluded.public,
    file_size_limit    = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;


-- -----------------------------------------------------------------------------
-- 2. Regras do Storage: cada pessoa mexe só na própria pasta; a equipe apaga qualquer uma
-- -----------------------------------------------------------------------------
drop policy if exists "avatares: envia na própria pasta" on storage.objects;
create policy "avatares: envia na própria pasta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "avatares: vê a própria pasta" on storage.objects;
create policy "avatares: vê a própria pasta"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatares'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or privado.eh_moderador())
  );

drop policy if exists "avatares: apaga da própria pasta" on storage.objects;
create policy "avatares: apaga da própria pasta"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatares'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or privado.eh_moderador())
  );
