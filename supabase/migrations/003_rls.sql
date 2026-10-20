-- =============================================================================
-- 003 · SEGURANÇA (RLS · Row Level Security)
-- Diz, linha por linha, quem pode ler e quem pode mudar cada tabela.
--
-- Para estudar:
--   enable row level security → liga a proteção. Sem nenhuma regra, NINGUÉM
--                               (pela API) lê ou escreve: tudo começa fechado.
--   create policy             → abre uma porta específica
--   for select / insert / update / delete → para qual ação a regra vale
--   to anon          → visitante (não logado, usa a chave anon)
--   to authenticated → pessoa logada
--   using (...)      → quais linhas a pessoa ENXERGA (ou pode mexer)
--   with check (...) → como a linha precisa FICAR depois de gravar
--   (select auth.uid()) → o id de quem está logado. O "select" em volta faz o banco
--                        calcular uma vez só por consulta (fica mais rápido).
--
-- Importante: a chave service_role (só nas Edge Functions) ignora o RLS.
-- Por isso ela NUNCA vai para o front-end.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. LIGAR O RLS EM TODAS AS TABELAS (nenhuma fica aberta)
-- -----------------------------------------------------------------------------
alter table public.perfis                 enable row level security;
alter table public.perfis_privados        enable row level security;
alter table public.categorias             enable row level security;
alter table public.anuncios               enable row level security;
alter table public.anuncio_texto_original enable row level security;
alter table public.anuncio_alerta_ia      enable row level security;
alter table public.anuncio_fotos          enable row level security;
alter table public.favoritos              enable row level security;
alter table public.denuncias              enable row level security;
alter table public.moderacao_log          enable row level security;
alter table public.pedidos_selo           enable row level security;
alter table public.destaques              enable row level security;


-- -----------------------------------------------------------------------------
-- 2. PERFIS (público): todos leem; o dono muda nome e bairro
--    (o gatilho do arquivo 002 impede mudar o selo "verificado")
-- -----------------------------------------------------------------------------
create policy "perfis: todos leem"
  on public.perfis for select
  to anon, authenticated
  using (true);

create policy "perfis: dono ou moderacao altera"
  on public.perfis for update
  to authenticated
  using (id = (select auth.uid()) or public.eh_moderador())
  with check (id = (select auth.uid()) or public.eh_moderador());


-- -----------------------------------------------------------------------------
-- 3. PERFIS PRIVADOS: só o dono lê o seu; só a moderação altera
--    (papel, suspensão etc. o morador não muda de jeito nenhum)
-- -----------------------------------------------------------------------------
create policy "perfis_privados: dono ou moderacao le"
  on public.perfis_privados for select
  to authenticated
  using (id = (select auth.uid()) or public.eh_moderador());

create policy "perfis_privados: so moderacao altera"
  on public.perfis_privados for update
  to authenticated
  using (public.eh_moderador())
  with check (public.eh_moderador());


-- -----------------------------------------------------------------------------
-- 4. CATEGORIAS: todos veem as ativas; a moderação vê e muda todas
-- -----------------------------------------------------------------------------
create policy "categorias: todos veem as ativas"
  on public.categorias for select
  to anon, authenticated
  using (ativa or public.eh_moderador());

create policy "categorias: moderacao cria"
  on public.categorias for insert
  to authenticated
  with check (public.eh_moderador());

create policy "categorias: moderacao altera"
  on public.categorias for update
  to authenticated
  using (public.eh_moderador())
  with check (public.eh_moderador());

create policy "categorias: moderacao apaga"
  on public.categorias for delete
  to authenticated
  using (public.eh_moderador());


-- -----------------------------------------------------------------------------
-- 5. ANÚNCIOS
-- Ler:   todos veem os "ativo"; o dono vê os seus; a moderação vê tudo.
--        (Uma regra só, com "ou", é mais rápida que três regras separadas.)
-- Criar: logado, em nome próprio, como "pendente" e sem estar suspenso.
-- Mudar: o dono só deixa como "pendente" ou "encerrado"; a moderação decide o resto.
-- Apagar: o dono apaga os seus; a moderação apaga qualquer um.
-- -----------------------------------------------------------------------------
create policy "anuncios: ver ativos, os seus ou tudo (moderacao)"
  on public.anuncios for select
  to anon, authenticated
  using (
    status = 'ativo'
    or autor_id = (select auth.uid())
    or public.eh_moderador()
  );

create policy "anuncios: logado cria pendente"
  on public.anuncios for insert
  to authenticated
  with check (
    autor_id = (select auth.uid())
    and status = 'pendente'
    and not public.esta_suspenso()
  );

create policy "anuncios: dono edita ou moderacao decide"
  on public.anuncios for update
  to authenticated
  using (autor_id = (select auth.uid()) or public.eh_moderador())
  with check (
    public.eh_moderador()
    or (autor_id = (select auth.uid()) and status in ('pendente', 'encerrado'))
  );

create policy "anuncios: dono ou moderacao apaga"
  on public.anuncios for delete
  to authenticated
  using (autor_id = (select auth.uid()) or public.eh_moderador());


-- -----------------------------------------------------------------------------
-- 6. TEXTO ORIGINAL: só o dono e a moderação leem; o dono grava ao publicar
-- -----------------------------------------------------------------------------
create policy "texto_original: dono ou moderacao le"
  on public.anuncio_texto_original for select
  to authenticated
  using (public.eh_dono_do_anuncio(anuncio_id) or public.eh_moderador());

create policy "texto_original: dono grava"
  on public.anuncio_texto_original for insert
  to authenticated
  with check (public.eh_dono_do_anuncio(anuncio_id));


-- -----------------------------------------------------------------------------
-- 7. ALERTA DA IA: só a moderação lê.
--    Ninguém grava pela API: só a Edge Function, com a chave de servidor.
-- -----------------------------------------------------------------------------
create policy "alerta_ia: so moderacao le"
  on public.anuncio_alerta_ia for select
  to authenticated
  using (public.eh_moderador());


-- -----------------------------------------------------------------------------
-- 8. FOTOS: quem vê o anúncio vê as fotos; só o dono põe e tira
--    O "exists" consulta "anuncios" e respeita as regras de lá (item 5).
-- -----------------------------------------------------------------------------
create policy "fotos: quem ve o anuncio ve as fotos"
  on public.anuncio_fotos for select
  to anon, authenticated
  using (exists (select 1 from public.anuncios a where a.id = anuncio_id));

create policy "fotos: dono adiciona"
  on public.anuncio_fotos for insert
  to authenticated
  with check (public.eh_dono_do_anuncio(anuncio_id));

create policy "fotos: dono ou moderacao remove"
  on public.anuncio_fotos for delete
  to authenticated
  using (public.eh_dono_do_anuncio(anuncio_id) or public.eh_moderador());


-- -----------------------------------------------------------------------------
-- 9. FAVORITOS: cada um vê, cria e apaga só os seus
-- -----------------------------------------------------------------------------
create policy "favoritos: so os seus (ler)"
  on public.favoritos for select
  to authenticated
  using (perfil_id = (select auth.uid()));

create policy "favoritos: so os seus (criar)"
  on public.favoritos for insert
  to authenticated
  with check (perfil_id = (select auth.uid()));

create policy "favoritos: so os seus (apagar)"
  on public.favoritos for delete
  to authenticated
  using (perfil_id = (select auth.uid()));


-- -----------------------------------------------------------------------------
-- 10. DENÚNCIAS: só a moderação lê e resolve.
--     Quem denuncia passa pela Edge Function "denunciar" (sem regra de insert aqui).
-- -----------------------------------------------------------------------------
create policy "denuncias: moderacao le"
  on public.denuncias for select
  to authenticated
  using (public.eh_moderador());

create policy "denuncias: moderacao resolve"
  on public.denuncias for update
  to authenticated
  using (public.eh_moderador())
  with check (public.eh_moderador());


-- -----------------------------------------------------------------------------
-- 11. HISTÓRICO DA MODERAÇÃO: a moderação lê e registra em nome próprio.
--     Sem regra de update e delete = ninguém edita nem apaga o histórico.
-- -----------------------------------------------------------------------------
create policy "moderacao_log: moderacao le"
  on public.moderacao_log for select
  to authenticated
  using (public.eh_moderador());

create policy "moderacao_log: moderacao registra"
  on public.moderacao_log for insert
  to authenticated
  with check (public.eh_moderador() and moderador_id = (select auth.uid()));


-- -----------------------------------------------------------------------------
-- 12. PEDIDOS DE SELO: o dono pede e acompanha; a moderação decide
-- -----------------------------------------------------------------------------
create policy "pedidos_selo: dono ou moderacao le"
  on public.pedidos_selo for select
  to authenticated
  using (perfil_id = (select auth.uid()) or public.eh_moderador());

create policy "pedidos_selo: logado pede para si"
  on public.pedidos_selo for insert
  to authenticated
  with check (
    perfil_id = (select auth.uid())
    and status = 'em_analise'
    and motivo is null
    and not public.esta_suspenso()
  );

create policy "pedidos_selo: moderacao decide"
  on public.pedidos_selo for update
  to authenticated
  using (public.eh_moderador())
  with check (public.eh_moderador());


-- -----------------------------------------------------------------------------
-- 13. DESTAQUES: o dono contrata para o próprio anúncio; a moderação aprova.
--     A vitrine não lê esta tabela: ela usa anuncios.destaque_ate (arquivo 002).
-- -----------------------------------------------------------------------------
create policy "destaques: dono ou moderacao le"
  on public.destaques for select
  to authenticated
  using (perfil_id = (select auth.uid()) or public.eh_moderador());

create policy "destaques: dono contrata para o proprio anuncio"
  on public.destaques for insert
  to authenticated
  with check (
    perfil_id = (select auth.uid())
    and public.eh_dono_do_anuncio(anuncio_id)
    and status = 'em_analise'
    and pagamento_simulado
    and not public.esta_suspenso()
  );

create policy "destaques: moderacao decide"
  on public.destaques for update
  to authenticated
  using (public.eh_moderador())
  with check (public.eh_moderador());
