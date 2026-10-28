# AGENTS.md · Regras para quem programa neste projeto

Este arquivo é para qualquer IA (ou pessoa) que vá escrever código aqui. **Leia até o fim antes de começar.**

## Quem é a dona do projeto e como ela quer trabalhar

- A Vanessa é desenvolvedora front-end e **está aprendendo React**.
- **Comente o código em português, em cada parte**: o que a função faz, o que recebe e o que devolve.
- Divida o código em **funções pequenas e com nomes claros** (`buscarAnuncios`, `formatarPreco`), nada de um arquivo gigante.
- Explique **passo a passo e em linguagem simples** o que foi feito e por quê.
- Trabalhe **uma etapa por vez**. A ordem está em [docs/08-etapas.md](docs/08-etapas.md). Não pule etapas nem adiante coisas de etapas futuras.
- Ao terminar uma etapa, **mostre como testar** (o que abrir e o que clicar) e marque os itens no `docs/08-etapas.md`.
- Entregue **arquivos completos**, prontos para colar. Nada de "o resto continua igual".

## Trabalho em paralelo (mais de uma IA no projeto)

- O projeto começou com duas IAs, cada uma numa frente: o **Cursor** (telas e navegação) e o **Claude** (banco, IA e motion). Desde 27/out/2026, todas as frentes são da Vanessa, e o Claude ajuda em todas.
- **Antes de começar, leia o [docs/QUADRO.md](docs/QUADRO.md):** ele diz quem está em qual etapa e quais pastas cada um pode mexer.
- "Uma etapa por vez" vale **para cada frente**. Não faça a etapa que está com a outra frente; se precisar dela, avise a Vanessa.
- Cada frente trabalha numa **branch própria**, criada a partir do `main` atualizado.
- Commits no padrão **Conventional Commits**, em português: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.

## Fontes da verdade

1. **O que fazer:** [docs/02-requisitos.md](docs/02-requisitos.md)
2. **Como deve parecer:** o Figma ([ISAC CONECTA - MOBILE](https://www.figma.com/design/znliKOBTD6lG8lu9o9GTQq)) e o [docs/06-telas-e-design.md](docs/06-telas-e-design.md)
3. **Como os dados são guardados:** [docs/04-banco-de-dados.md](docs/04-banco-de-dados.md)
4. **Decisões já tomadas:** [docs/10-decisoes.md](docs/10-decisoes.md). Não reabra essas decisões sem perguntar.

Se algo não estiver nesses documentos, **pergunte antes de inventar**.

## Regras de segurança (obrigatórias)

- **Nunca** coloque chaves ou senhas no código. Use o `.env` (que fica fora do Git) e mantenha o `.env.example` atualizado só com os nomes das variáveis.
- No front-end, use **apenas** a chave pública do Supabase (`anon`). A chave `service_role` e a chave da IA ficam **só** nas Edge Functions, como *secrets*.
- Toda tabela tem **RLS ligado** (Row Level Security). Nenhuma tabela fica aberta.
- **Escape** todo texto que vem do usuário ou da IA. Não use `dangerouslySetInnerHTML`.
- Links de WhatsApp montados com `encodeURIComponent`.
- Valide os dados **no servidor** (RLS e Edge Function), não só no formulário.
- Não registre no console dados pessoais (telefone, nome) em produção.
- Ao importar conversas do WhatsApp, **remova nomes e telefones de quem não é o anunciante** antes de mandar para a IA.

Checklist completo: [docs/07-seguranca-e-lgpd.md](docs/07-seguranca-e-lgpd.md).

## Padrões de código

- React com **componentes de função** e hooks. JavaScript (sem TypeScript, por enquanto).
- Arquivos de componentes com nome em **PascalCase** e em português, iguais ao Figma: `Botao.jsx`, `CardAnuncio.jsx`, `SeloStatus.jsx`, `NavegacaoInferior.jsx`.
- Funções e variáveis em **camelCase**, em português: `buscarAnuncios`, `anuncioSelecionado`.
- Tudo que fala com o Supabase fica em `src/services/`. As telas **não** chamam o Supabase direto.
- Estilos: CSS comum com as variáveis de `src/styles/tokens.css`. **Não** escreva cores em hexadecimal nos componentes; use `var(--cor-...)`.
- Acessibilidade:
  - alvo de toque com no mínimo 44 px;
  - `aria-label` nos botões que só têm ícone;
  - contraste WCAG AA.
- Commits pequenos, em português: `feat: vitrine com dados falsos`, `fix: preço nulo vira "A combinar"`.

## Regras de produto que não podem ser quebradas

- **Todo anúncio passa pela moderação** antes de aparecer na vitrine (status `pendente`).
- A responsabilidade pelo anúncio é de **quem publica**, não do ISAC. Esse aviso aparece no Cadastro, no Publicar e no Detalhe.
- Cores dos status, em cor forte, como um semáforo (D18, tokens `--cor-selo-*`):
  - Ativo (no ar): **azul**
  - Pendente (aguardando análise): **amarelo**
  - Ajuste pedido: **vermelho claro**
  - Recusado: **vermelho**
  - Encerrado: **cinza**
- Botões:
  - "Cancelar" é sempre branco com contorno cinza (`tipo="cancelar"`).
  - A ação principal das folhas e confirmações é terracota (`tipo="destaque"`).
  - Ações que barram ou apagam (Recusar, Excluir) usam vermelho.
  - Botões desabilitados ficam cinza com contorno.
- O pagamento do destaque é **simulado**, sem cobrança real nesta versão, e mostra o selo "Ambiente de teste".
