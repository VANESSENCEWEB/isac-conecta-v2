# Guia do banco · Etapa 4

Este guia explica, passo a passo, o que tem nesta pasta, como rodar no seu projeto do Supabase e como conferir que a segurança funciona.

## O que tem aqui

| Arquivo | O que faz |
|---|---|
| `migrations/001_tabelas.sql` | Cria as 12 tabelas e as regras de formato de cada coluna (tamanho do título, preço não negativo, status válidos…) |
| `migrations/002_funcoes_e_gatilhos.sql` | Regras que o banco aplica sozinho: cria o perfil no cadastro, devolve o anúncio editado para a moderação, tira do ar com 3 denúncias… |
| `migrations/003_rls.sql` | A segurança: quem pode ler e quem pode mudar cada tabela |
| `migrations/004_funcoes_fora_da_api.sql` | Move as funções de apoio para o schema `privado`, que a API não publica (zera 6 avisos do Security Advisor) |
| `seed.sql` | Os dados da demo: 6 categorias, 12 contas, 10 anúncios ativos, 3 pendentes, 2 destaques |
| `testes/rls_testes.sql` | 31 testes que tentam burlar a segurança e mostram OK ou FALHOU |

## Como rodar (uma vez, na ordem)

1. Abra o seu projeto no Supabase → **SQL Editor** → **New query**.
2. Cole o conteúdo de `migrations/001_tabelas.sql` e clique em **Run**. Deve aparecer "Success".
3. Faça o mesmo com `002_funcoes_e_gatilhos.sql`.
4. Depois com `003_rls.sql`.
5. Depois com `004_funcoes_fora_da_api.sql`.
6. Depois com `seed.sql`.
7. Por último, `testes/rls_testes.sql`. Aparece uma tabela com 31 linhas. **Todas precisam dizer OK.**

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

## Como eu testei antes de te entregar

Rodei os arquivos num PostgreSQL 16 local que imita o Supabase (os papéis `anon` e `authenticated`, o `auth.uid()` e a tabela `auth.users`). Depois rodei os 31 testes. Todos deram OK, e o banco ficou igual depois dos testes. Rodar o `seed.sql` duas vezes também não duplica nada.
