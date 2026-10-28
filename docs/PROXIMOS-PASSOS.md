# Próximos passos · o que falta para finalizar o ISAC Conecta

Ponto de partida: a release **`v0.9.0`** do V2 (28/out/2026). Tudo até ali está testado e funcionando.
Quem continuar o projeto (pessoa ou IA) **lê este arquivo, o `AGENTS.md` e o `docs/08-etapas.md` antes de começar.**

## 1. Regras para não quebrar o que já existe

1. **Uma etapa por branch**, criada a partir do `main` atualizado. Um Pull Request por etapa. Nada direto no `main`.
2. **Não edite as migrations que já existem** (`supabase/migrations/001` a `013`): elas já rodaram no Supabase. Mudança no banco = arquivo novo (`014_...sql`, `015_...sql`) **com o arquivo de testes junto** em `supabase/testes/` (mesmo modelo dos outros: cada teste termina com `raise`, mostra OK ou FALHOU).
3. **Não reescreva telas prontas** nem mude nomes de arquivos, funções ou rotas existentes. Só acrescente. Se precisar mudar algo pronto, explique no Pull Request o porquê.
4. Antes de abrir o Pull Request, rode e deixe passando:
   - `npm run lint`
   - `node --test src/**/*.test.js src/*/*.test.js`
   - `npm run build`
5. Siga o `AGENTS.md`: comentários em português em cada função (o que faz, o que recebe, o que devolve), funções pequenas, cores só com `var(--cor-...)` de `src/styles/tokens.css`, alvo de toque de 44 px, `aria-label` em botão só com ícone, nada de `dangerouslySetInnerHTML`.
6. Tudo que fala com o Supabase fica em `src/services/`. Regra pura (sem banco) fica em `src/utils/`, **com teste** (`*.test.js`).
7. **Segurança:** nenhuma chave no código. No front, só a chave pública (`anon`). A chave de servidor e a da IA ficam só nos *secrets* das Edge Functions. Toda tabela nova com RLS ligado.
8. **Dados só fictícios.** Conversa real de grupo nunca entra no repositório (LGPD).
9. **Nenhuma menção a IA** (nome de ferramenta, assistente, coautoria) em código, commits ou nos arquivos que vão para o `isac-conecta-pi`.
10. Decisões já tomadas estão em `docs/10-decisoes.md` (D01 a D23). Não reabrir sem perguntar à Vanessa.
11. Ao terminar cada etapa: marcar os itens no `docs/08-etapas.md`, escrever **como testar** no Pull Request e listar os arquivos alterados.

## 2. O que falta, na ordem sugerida

| # | Etapa | O que fazer | Onde começar |
|---|---|---|---|
| ~~1~~ | ~~**11 · Painel de impacto**~~ (feito) | Uma *view* SQL só com números somados (anúncios ativos, fila, denúncias abertas, novos moradores no mês, receita de destaques ativos, categorias com mais anúncios) e a tela `/equipe/painel` com a barra até a meta de R$ 2.000/mês (RF36). Sem dado pessoal. | Rota `/equipe/painel` em `src/App.jsx` (hoje mostra `TelaEtapa`). Valores dos planos em `src/utils/comercio.js` (D22) |
| ~~2~~ | ~~**10 · Termo de Destaque**~~ (feito) | Página própria do Termo de Destaque (texto curto, linguagem simples) e trocar o link do aceite em `src/pages/comercio/ContratarDestaque.jsx` | `src/pages/Regras.jsx` (Termos e Privacidade) como modelo |
| 3 | **Menu do topo** | O botão de menu (☰) hoje mostra "entra numa etapa seguinte". Criar as páginas: **Instituto ISAC** (quem é, contato, números públicos do painel), **Dicas de segurança** e **Notícias** (posts simples, bons para SEO) | `onMenu` em `src/components/CascaPagina.jsx`, `src/pages/Vitrine.jsx`, `src/pages/Detalhe.jsx` |
| 4 | **Acessibilidade** | VLibras (script oficial do governo), botão A+ (aumentar a letra do site todo) e, se der, busca por voz na vitrine | `index.html` e o cabeçalho (`src/components/Cabecalho.jsx`) |
| 5 | **10b · Melhorar com IA** | Só para comércio (D17): a IA sugere título e descrição melhores; a pessoa vê o antes e o depois e escolhe. **Mexe na Edge Function**: criar um modo novo, sem mudar os modos que já existem | `supabase/functions/classificar-anuncio/` e `supabase/GUIA-IA.md` |
| 6 | **Pequenos** | Bairro em lista (dropdown) no cadastro; busca na tela "Qual desses é você?"; criar categoria nova pela tela (com ícone e cor); excluir a própria conta (precisa de Edge Function com a chave de servidor) | `docs/08-etapas.md` |
| 7 | **12 · Entrega** | Rodar o checklist `docs/07-seguranca-e-lgpd.md` e o `docs/09-testes-e-demo.md`, testar no celular e no computador, montar o roteiro da demo | `docs/09-testes-e-demo.md` |

### 2b. Revisão da Vanessa em 28/out/2026 (testes com uma conversa real do grupo)

| Etapa | O que fazer |
|---|---|
| **A · Navegação** | Cabeçalho **fixo** em todas as páginas e no celular; botão **Voltar** na análise da IA (passo 2) e em Meu perfil; corrigir a "bolha" branca embaixo do botão "Revisar e publicar" no computador |
| **B · Publicar** | Versão de **computador** do passo 1; o quadro **"Como exportar a conversa do WhatsApp"** vem primeiro, com passo a passo e ícones; efeito mais **tecnológico** (brilho neon azul e verde) nas mensagens enquanto a IA lê |
| **C · Dono da mensagem** | Na importação, avisar quando o autor escolhido não parece ser a conta (nome ou telefone diferente) e marcar o anúncio para a moderação conferir. Decidir com a Vanessa se o cadastro terá **código de confirmação** do telefone (SMS ou WhatsApp têm custo) |
| **D · Morador e comércio** | Explicar na tela a diferença (morador publica de graça; comércio verificado tem selo e pode aparecer no topo); **chamada para assinar** no perfil do morador, depois de publicar e na vitrine; **perfil do morador responsivo** (celular e computador) |
| **E · Rodapé e páginas** | Rodapé do computador com as páginas de um marketplace: Como funciona, Para o comércio (planos), Dicas de segurança, Perguntas frequentes, Fale conosco, Sobre o Instituto ISAC (com link para o site do Instituto), Termos, Privacidade e Termo de Destaque |
| **F · Fácil para todo mundo** | Ícones e textos curtos nas telas principais, pensando em quem só usa o WhatsApp (copiar e colar, mandar mensagem) |
| **Pendência** | **Contato do ISAC em "Precisa de ajuda"**: a Vanessa vai passar o número/WhatsApp oficial |

## 3. Como testar no computador

1. `npm install` e `npm run dev`.
2. O `.env` precisa de `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (só a chave pública).
3. A faixa "Perfil de teste" só aparece no `npm run dev`. Para testar o banco de verdade, entre com uma conta real.
4. SQL novo: rodar no SQL Editor do Supabase, na ordem, e depois o arquivo de testes (escolher "Run without RLS"; todas as linhas OK).

## 4. Como a Vanessa leva para o PI

```
git pull
git fetch lab
git checkout lab/main -- src supabase docs/08-etapas.md docs/02-requisitos.md docs/10-decisoes.md vercel.json .env.example
git status
git add -A
git commit -m "feat: ..."
git push
```

Não copiar `AGENTS.md`, `docs/QUADRO.md` nem este arquivo.
