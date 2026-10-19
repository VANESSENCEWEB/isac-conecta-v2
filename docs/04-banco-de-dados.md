# 04 · Banco de dados (Supabase / PostgreSQL)

Este é o **desenho** do banco. O SQL de verdade vai para `supabase/migrations/` na **Etapa 4**, onde será revisado e testado. Aqui ele aparece para explicar cada parte.

## Mapa das tabelas

```
auth.users (do Supabase)
   │ 1:1
   ▼
perfis ───────────────┐ 1:N
   │ 1:N              ▼
   │             anuncios ─── 1:N ── anuncio_fotos
   │                │  │
   │                │  ├── 1:N ── denuncias
   │                │  ├── 1:N ── moderacao_log
   │                │  └── 1:N ── destaques
   │                └── N:1 ── categorias
   ├── N:N (favoritos) ── anuncios
   └── 1:N ── pedidos_selo
```

## Tabelas

### `perfis`
Dados públicos e o papel de cada pessoa. É criada automaticamente quando a conta é cadastrada (gatilho em `auth.users`).

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | uuid PK | igual a `auth.users.id` |
| `nome` | text | apelido mostrado no anúncio |
| `telefone` | text único | só números, com DDD |
| `bairro` | text | |
| `papel` | text | `morador` (padrão), `comercio` ou `moderador` |
| `verificado` | boolean | `true` quando o pedido de selo foi aprovado |
| `suspenso_ate` | timestamptz | null = não está suspenso |
| `aceitou_termos_em` | timestamptz | |
| `versao_termos` | text | ex.: `1.0` |
| `criado_em` | timestamptz | `now()` |

### `categorias`
| Coluna | Tipo | Observação |
|---|---|---|
| `id` | serial PK | |
| `slug` | text único | `produtos`, `servicos`, `imoveis`, `vagas`, `eventos`, `comunitario` |
| `nome` | text | |
| `ordem` | int | ordem na vitrine |
| `ativa` | boolean | desligada = some da vitrine |

### `anuncios`
| Coluna | Tipo | Observação |
|---|---|---|
| `id` | uuid PK | |
| `autor_id` | uuid → perfis | |
| `categoria_id` | int → categorias | |
| `titulo` | text | até 80 caracteres |
| `descricao` | text | até 1.000 caracteres |
| `preco` | numeric(10,2) | null = "A combinar" |
| `tipo_preco` | text | `valor`, `a_combinar`, `gratis`, `diaria`, `salario` |
| `whatsapp` | text | só números |
| `bairro` | text | |
| `latitude`, `longitude` | numeric | opcionais, usados no "perto de você" |
| `origem` | text | `colado` ou `importado` |
| `texto_original` | text | o que a pessoa colou (só o dono e o moderador veem) |
| `alerta_ia` | text | ex.: "preço muito abaixo do normal" (só o moderador vê) |
| `grupo_duplicado` | uuid | anúncios iguais compartilham o mesmo valor |
| `status` | text | `pendente`, `ajuste`, `ativo`, `recusado`, `encerrado` |
| `motivo_moderacao` | text | motivo escolhido na lista |
| `mensagem_moderacao` | text | mensagem para o anunciante |
| `criado_em`, `atualizado_em` | timestamptz | |

### Demais tabelas
- **`anuncio_fotos`:** `id`, `anuncio_id`, `caminho` (no Storage), `ordem`. Até 4 por anúncio.
- **`favoritos`:** `perfil_id`, `anuncio_id`, `criado_em`. A chave primária é o par.
- **`denuncias`:** `id`, `anuncio_id`, `perfil_id` (null se for visitante), `motivo`, `detalhe`, `status` (`aberta`/`resolvida`), `criado_em`.
- **`moderacao_log`:** `id`, `anuncio_id`, `moderador_id`, `acao` (`aprovar`, `ajuste`, `recusar`, `retirar`, `manter`), `motivo`, `mensagem`, `criado_em`. É o histórico de quem decidiu o quê.
- **`pedidos_selo`:** `id`, `perfil_id`, `nome_comercio`, `endereco`, `instagram`, `foto_fachada`, `status` (`em_analise`/`aprovado`/`recusado`), `motivo`, `criado_em`.
- **`destaques`:** `id`, `anuncio_id`, `perfil_id`, `plano`, `valor`, `inicio`, `fim`, `status` (`em_analise`/`ativo`/`expirado`/`removido`), `pagamento_simulado` (sempre `true` nesta versão), `codigo_comprovante`, `aceitou_termo_destaque_em`.

## Regras de segurança (RLS), em português

| Tabela | Quem lê | Quem cria | Quem altera / apaga |
|---|---|---|---|
| `perfis` | Todos veem `nome`, `bairro` e `verificado` (por uma *view* pública); cada um vê o próprio perfil completo | Gatilho do cadastro | O dono altera os próprios dados (exceto `papel`, `verificado` e `suspenso_ate`); o moderador altera tudo |
| `categorias` | Todos (só as ativas; o moderador vê todas) | Moderador | Moderador |
| `anuncios` | Todos veem os `ativo`; o dono vê os próprios em qualquer status; o moderador vê todos | Logado e não suspenso, com `autor_id = auth.uid()` e `status = 'pendente'` | O dono edita os próprios, e o status volta para `pendente`; o dono pode encerrar; **só o moderador** muda para `ativo`, `ajuste` ou `recusado` |
| `anuncio_fotos` | Igual ao anúncio | Dono do anúncio | Dono do anúncio |
| `favoritos` | Só o dono | Só o dono | Só o dono |
| `denuncias` | Só o moderador | Pela Edge Function `denunciar` (que limita repetição) | Moderador |
| `moderacao_log` | Moderador | Moderador | Ninguém (o histórico não se apaga) |
| `pedidos_selo` | Dono e moderador | Comércio | Moderador |
| `destaques` | Dono e moderador; todos veem que um anúncio "está em destaque" | Comércio | Moderador |

### Exemplo de SQL (rascunho para a Etapa 4)

```sql
-- Função de apoio: o usuário logado é moderador?
create or replace function public.eh_moderador()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from perfis where id = auth.uid() and papel = 'moderador'
  );
$$;

alter table anuncios enable row level security;

-- Qualquer pessoa vê anúncios ativos
create policy "ver anuncios ativos" on anuncios
  for select using (status = 'ativo');

-- O dono vê os próprios anúncios em qualquer status
create policy "dono ve os seus" on anuncios
  for select using (autor_id = auth.uid());

-- O moderador vê tudo
create policy "moderador ve tudo" on anuncios
  for select using (eh_moderador());

-- Criar: só logado, só em nome próprio e sempre como pendente
create policy "morador cria pendente" on anuncios
  for insert with check (
    autor_id = auth.uid()
    and status = 'pendente'
    and not exists (
      select 1 from perfis
      where id = auth.uid() and suspenso_ate > now()
    )
  );

-- O dono edita o que é seu, mas só pode deixar como pendente ou encerrado
create policy "dono edita" on anuncios
  for update using (autor_id = auth.uid())
  with check (autor_id = auth.uid() and status in ('pendente', 'encerrado'));

-- O moderador muda qualquer status
create policy "moderador decide" on anuncios
  for update using (eh_moderador()) with check (eh_moderador());
```

## Login com telefone e senha (sem SMS)

O Supabase faz login por **e-mail + senha** sem custo. Como o grupo decidiu usar telefone sem SMS, o truque é:

- No cadastro, o telefone `81999999999` vira o e-mail técnico `81999999999@tel.isacconecta.app`.
- Ele nunca é mostrado nem usado para enviar e-mail.
- No painel do Supabase, deixe **desligada** a confirmação de e-mail.
- O telefone real fica salvo em `perfis.telefone`.

Recuperar a senha sem SMS fica manual nesta versão: a pessoa fala com o ISAC, e o moderador redefine a senha pelo painel do Supabase.

## Dados de exemplo (`seed.sql`)

Para a demo:
- as 6 categorias;
- 1 moderador;
- 3 moradores;
- 2 comércios;
- cerca de 12 anúncios ativos, os mesmos do Figma (fogão, conserto de geladeira, auxiliar de cozinha, feira de trocas, apartamento com varanda…);
- 3 anúncios pendentes, um deles com alerta de golpe.
