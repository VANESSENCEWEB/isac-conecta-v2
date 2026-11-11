# Guia do banco · Etapa 4

Este guia explica, passo a passo, o que tem nesta pasta, como rodar no seu projeto do Supabase e como conferir que a segurança funciona.

## O que tem aqui

| Arquivo | O que faz |
|---|---|
| `migrations/001_tabelas.sql` | Cria as 12 tabelas e as regras de formato de cada coluna (tamanho do título, preço não negativo, status válidos…) |
| `migrations/002_funcoes_e_gatilhos.sql` | Regras que o banco aplica sozinho: cria o perfil no cadastro, devolve o anúncio editado para a moderação, tira do ar com 3 denúncias… |
| `migrations/003_rls.sql` | A segurança: quem pode ler e quem pode mudar cada tabela |
| `migrations/004_funcoes_fora_da_api.sql` | Move as funções de apoio para o schema `privado`, que a API não publica (zera 6 avisos do Security Advisor) |
| `migrations/005_convites.sql` | Os convites: o ISAC importa o grupo e convida o dono de cada anúncio (decisão D15). Explicação no fim deste guia |
| `migrations/006_whatsapp_da_conta.sql` | O WhatsApp do anúncio do morador é sempre o telefone da conta (decisão D16). Comércio verificado pode usar o número da loja |
| `migrations/007_limite_da_ia.sql` | Conta as análises com IA de cada pessoa por dia (limite justo da IA grátis, decisão D17) |
| `migrations/009_fotos.sql` | Fotos no Storage (bucket `anuncios`, 1 MB, WebP ou JPEG), regras da pasta de cada pessoa e foto obrigatória em produtos e imóveis (D19) |
| `migrations/008_moderar_anuncio.sql` | A função `moderar_anuncio`: aprovar, pedir ajuste ou recusar, gravando no histórico junto (Etapa 9) |
| `migrations/014_painel_de_impacto.sql` | Painel de impacto: a função `painel_de_impacto` devolve só números somados, e só para a equipe |
| `migrations/013_foto_de_perfil.sql` | Foto de perfil: pasta `avatares` no Storage (300 KB, WebP ou JPEG), cada pessoa só na própria pasta, a equipe apaga foto imprópria (D23) |
| `migrations/012_comercio.sql` | Área do comércio: planos com preço fixo no banco, contratar destaque (pagamento simulado), a equipe aprova, recusa ou retira, e o pedido do selo Verificado (D22) |
| `migrations/011_usuarios_e_categorias.sql` | Suspender e reativar contas (com motivo que a pessoa lê) e ligar, desligar e ordenar categorias (D21) |
| `migrations/010_denuncias.sql` | Denúncias: `denunciar_anuncio` (com proteção contra abuso), RN09 só com 3 contas diferentes e `resolver_denuncias` para a equipe manter ou retirar (D20) |
| `migrations/018_codigo_de_recuperacao.sql` | Código de recuperação da senha (D25): `gerar_codigo_recuperacao`, `tem_codigo_recuperacao` e, só para a Edge Function, `conferir_codigo_recuperacao` e `renovar_codigo_recuperacao` |
| `seed.sql` | Os dados da demo: 6 categorias, 12 contas, 10 anúncios ativos, 3 pendentes, 2 destaques |
| `testes/rls_testes.sql` | 31 testes que tentam burlar a segurança e mostram OK ou FALHOU |
| `testes/convites_testes.sql` | 25 testes dos convites (quem lê, quem convida, quem aceita, SAIR, prazo de 7 dias) |
| `testes/whatsapp_testes.sql` | 4 testes do WhatsApp da conta |
| `testes/uso_ia_testes.sql` | 4 testes do limite da IA |
| `testes/painel_testes.sql` | 6 testes do painel |
| `testes/foto_de_perfil_testes.sql` | 8 testes da foto de perfil |
| `testes/comercio_testes.sql` | 18 testes do destaque e do selo |
| `testes/usuarios_categorias_testes.sql` | 12 testes de suspensão e categorias |
| `testes/codigo_recuperacao_testes.sql` | 20 testes do código de recuperação (quem gera, quem confere, bloqueio por erros, código que vale uma vez) |
| `testes/denuncias_testes.sql` | 10 testes das denúncias (quem denuncia, quem lê, RN09, manter e retirar) |

## Como rodar (uma vez, na ordem)

1. Abra o seu projeto no Supabase → **SQL Editor** → **New query**.
2. Cole o conteúdo de `migrations/001_tabelas.sql` e clique em **Run**. Deve aparecer "Success".
3. Faça o mesmo com `002_funcoes_e_gatilhos.sql`.
4. Depois com `003_rls.sql`.
5. Depois com `004_funcoes_fora_da_api.sql`.
6. Depois com `seed.sql`.
7. Por último, `testes/rls_testes.sql`. Aparece uma tabela com 31 linhas. **Todas precisam dizer OK.**

> **Já rodou até o 7 antes?** Rode só a `migrations/005_convites.sql` e depois `testes/convites_testes.sql` (25 linhas, todas OK). Depois, a `migrations/006_whatsapp_da_conta.sql` e `testes/whatsapp_testes.sql` (4 linhas, todas OK). Depois, a `migrations/007_limite_da_ia.sql` e `testes/uso_ia_testes.sql` (4 linhas, todas OK). Depois, a `migrations/008_moderar_anuncio.sql` e `testes/moderacao_testes.sql` (8 linhas, todas OK). E o `testes/meus_anuncios_testes.sql` (8 linhas, todas OK). Depois, a `migrations/009_fotos.sql` e `testes/fotos_testes.sql` (8 linhas, todas OK). Depois, a `migrations/010_denuncias.sql`, o `testes/denuncias_testes.sql` (10 linhas, todas OK) e o `testes/rls_testes.sql` de novo (o teste da RN09 mudou). Depois, a `migrations/011_usuarios_e_categorias.sql` e o `testes/usuarios_categorias_testes.sql` (12 linhas, todas OK). Depois, a `migrations/012_comercio.sql` e o `testes/comercio_testes.sql` (18 linhas, todas OK). Depois, a `migrations/013_foto_de_perfil.sql` e o `testes/foto_de_perfil_testes.sql` (8 linhas, todas OK). Depois, a `migrations/014_painel_de_impacto.sql` e o `testes/painel_testes.sql` (6 linhas, todas OK). Depois, a `migrations/018_codigo_de_recuperacao.sql` e o `testes/codigo_recuperacao_testes.sql` (20 linhas, todas OK). Aparece o aviso "pg_cron indisponível"? Veja a seção Convites no fim deste guia.

> Já rodou o seed antes da 004? Sem problema: rode a 004 agora e os testes de novo. As duas ordens foram testadas.

**Avisos do SQL Editor** (todos esperados):
- No 001, "creates tables without enabling RLS": clique em **Run and enable RLS**. O 003 liga de novo, sem erro.
- No seed, "destructive operations": clique em **Run query**. O `drop` só apaga a função temporária do próprio seed.
- Nos testes, os dois avisos juntos: clique em **Run without RLS**. A `resultado_testes` é temporária e some no fim.

Se algum passo der erro, pare e me mande a mensagem. Não rode o próximo.

Depois, no painel:
- **Authentication → Sign In / Providers → Email:** desligue **Confirm email**. O e-mail do login é técnico (`81999999999@tel.isacconecta.app`) e não recebe nada (decisão D05).
- **Advisors → Security Advisor:** deve mostrar **0 errors** e só **1 warning**: "Leaked password protection disabled". Essa checagem de senhas vazadas só existe nos planos pagos do Supabase; no plano Free ela fica desligada mesmo.

## As ideias principais, em português

### 1. Tudo começa fechado
Com o RLS ligado e sem nenhuma regra, ninguém lê nem escreve nada pela API. Cada `create policy` abre só uma porta específica. É mais seguro esquecer de abrir uma porta (o app avisa que não achou nada) do que esquecer de fechar.

### 2. Três "pessoas" diferentes
- **Visitante** (`anon`): só vê os anúncios ativos, as categorias, as fotos e o apelido de quem anunciou.
- **Logado** (`authenticated`): vê também os próprios anúncios em qualquer status, os próprios favoritos e o próprio telefone.
- **Moderação:** é um logado com `papel = 'moderador'`. Vê e decide tudo.

A chave `service_role` passa por cima de todas as regras. Por isso ela fica **só** nas Edge Functions e nunca no front.

### 3. O que é privado fica em tabela separada
O RLS protege **linhas**, não colunas. Se o telefone ficasse na mesma tabela do apelido, quem pudesse ver o apelido veria o telefone junto. Por isso:
- `perfis` (público): apelido, bairro e selo de verificado.
- `perfis_privados`: telefone, papel, suspensão e aceite dos Termos.
- `anuncio_texto_original`: o texto colado, que pode ter nomes e telefones de outras pessoas do grupo.
- `anuncio_alerta_ia`: o alerta de golpe, que só a moderação vê.

### 4. Gatilhos garantem as regras mesmo se o front errar
O front pode ter bug, ou alguém pode chamar a API direto. As regras importantes ficam no banco:
- **Cadastro:** o telefone vem do e-mail técnico, e o papel é sempre `morador`. Mandar `papel: 'moderador'` não adianta. Sem aceitar os Termos, o cadastro é recusado.
- **Anúncio novo:** sempre nasce `pendente`.
- **Anúncio editado:** volta para `pendente` e passa de novo pela moderação.
- **3 denúncias abertas:** o anúncio sai do ar sozinho e a ação fica no histórico.
- **Selo aprovado:** o perfil ganha o "Verificado".
- **Destaque aprovado:** o anúncio ganha a data `destaque_ate`, que a vitrine lê.

## Para o front (Etapas 5 e 6)

**Cadastro** (`services/auth.js`, Etapa 5):

```js
// O e-mail é técnico: feito a partir do telefone, só números, com DDD.
const email = `${telefone}@tel.isacconecta.app`

await supabase.auth.signUp({
  email,
  password: senha,
  options: {
    data: { nome, bairro, aceitou_termos: true, versao_termos: '1.0' },
  },
})
```

**Vitrine** (`services/anuncios.js`, Etapa 6). A consulta já traz o apelido e o selo de quem anunciou:

```js
supabase
  .from('anuncios')
  .select('id, titulo, preco, tipo_preco, bairro, cidade, destaque_ate, criado_em, categorias(slug, nome), perfis(nome, verificado), anuncio_fotos(caminho, ordem)')
  .eq('status', 'ativo')
  .order('criado_em', { ascending: false })
  .range(0, 19)
```

- **Em destaque:** use `destaque_ate > agora`.
- **Busca por palavra:** `.ilike('titulo', '%bolo%')` já usa o índice de busca criado no 001.

## Contas da demo

As 12 contas do seed nascem com uma **senha aleatória que ninguém sabe**. Assim, mesmo com o seed no GitHub, ninguém entra como moderador.

Para entrar com uma delas na apresentação, defina a senha você mesma no SQL Editor. Rode isto lá e **não salve a senha em nenhum arquivo**:

```sql
update auth.users
set encrypted_password = extensions.crypt('ESCOLHA-UMA-SENHA-FORTE', extensions.gen_salt('bf'))
where email = '81900000001@tel.isacconecta.app';  -- a conta "Equipe ISAC" (moderador)
```

Para virar moderadora com a sua própria conta, depois que o cadastro da Etapa 5 estiver pronto:

```sql
update public.perfis_privados set papel = 'moderador' where telefone = 'SEU-TELEFONE-COM-DDD';
```

## Convites (migration 005)

**Para que serve:** o ISAC importa a conversa do grupo e cada anúncio de outra pessoa vira um **convite**. Ele não aparece na vitrine. O dono recebe o link pelo WhatsApp do ISAC, entra com o telefone dele e confirma. Aí o anúncio é criado em nome dele, como `pendente`. Por que assim: decisão D15, em `docs/10-decisoes.md`.

**O caminho de um convite:**

| Status | O que aconteceu | Quem faz |
|---|---|---|
| `rascunho` | O moderador importou a conversa | Moderador (`insert` na tabela `convites`) |
| `convidado` | O moderador tocou em **Convidar** e mandou a mensagem | `convite_marcar_enviado` |
| `aceito` | O dono entrou e publicou: virou anúncio `pendente` | `aceitar_convite` |
| `recusado` | O dono tocou em **Não quero** ou respondeu SAIR | `recusar_convite` ou `registrar_nao_contatar` |
| (apagado) | Ninguém respondeu em 7 dias | A limpeza diária |

**As regras que o banco garante (mesmo se o front errar):**
- Um convite só por pessoa. Os anúncios do mesmo telefone vão juntos num link só.
- Quem pediu SAIR nem entra na fila na próxima importação.
- O link mostra só o anúncio e o final do telefone (`••••0000`). Nunca o nome, o número ou o texto original.
- Só o dono do telefone aceita. O WhatsApp do anúncio é o do login dele.
- Respondeu (sim ou não)? O nome, o telefone e o texto do convite são apagados na hora.
- A lista de "não contatar" (`historico_contato`) guarda só o hash do telefone, e ninguém lê pela API.

**Para o front (Etapa 9d, telas em `src/pages/equipe/FilaConvites.jsx`, `ImportarConvites.jsx` e `src/pages/visitante/ConviteAberto.jsx`; serviço em `src/services/convites.js`):**

```js
// Moderador: importar (o resultado da IA no modo convites traz nome_no_grupo e telefone_do_autor)
supabase.from('convites').insert(itens.map((item) => ({
  grupo, nome_no_grupo: item.nome_no_grupo, telefone: item.whatsapp ?? item.telefone_do_autor,
  texto_original: item.texto_original, alerta: item.alerta, categoria_id, titulo: item.titulo,
  descricao: item.descricao, preco: item.preco, tipo_preco: item.tipo_preco, bairro: item.bairro,
}))).select()
// A fila: supabase.from('convites').select('*').in('status', ['rascunho', 'convidado'])
// bloqueio = 'ja_convidado' → mostrar "Já recebeu convite" e esconder o botão Convidar

// Moderador: Convidar (devolve o código; o link é <site>/convite/<codigo>)
supabase.rpc('convite_marcar_enviado', { p_convite_id: id })
// Moderador: a pessoa respondeu SAIR no WhatsApp do ISAC
supabase.rpc('registrar_nao_contatar', { p_telefone: '81999990000' })

// Qualquer pessoa com o link (tela /convite/:codigo)
supabase.rpc('ver_convite', { p_codigo })      // null = link vencido ou já respondido
supabase.rpc('recusar_convite', { p_codigo })  // "Não quero"
// Logado com o telefone do convite
supabase.rpc('aceitar_convite', { p_codigo, p_aceitou: true, p_bairro: null })  // devolve os ids dos anúncios
```

**Limpeza automática (pg_cron):** apaga todo dia, às 3h, os convites que ninguém respondeu em 7 dias. Se a 005 avisar "pg_cron indisponível", ligue em **Database → Extensions → pg_cron → Enable** e rode de novo **só o último bloco** da 005 (o "8. LIMPEZA AUTOMÁTICA", do `do $$` até o fim). O arquivo inteiro não roda duas vezes, porque as tabelas já existem. Sem o pg_cron, a limpeza acontece a cada **Convidar**, e o link vencido já não abre.

## Como eu testei antes de te entregar

Rodei os arquivos num PostgreSQL 16 local que imita o Supabase (os papéis `anon` e `authenticated`, o `auth.uid()` e a tabela `auth.users`). Depois rodei os 31 testes, os 25 dos convites, os 4 do WhatsApp e os 4 do limite da IA. Todos deram OK, e o banco ficou igual depois dos testes. Rodar o `seed.sql` duas vezes também não duplica nada.
