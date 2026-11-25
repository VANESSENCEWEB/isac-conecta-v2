# Quadro de frentes

Quem está fazendo o quê, em qual branch e quais pastas pode mexer.
**Atualize este arquivo ao começar e ao terminar uma frente.**

## Como o trabalho anda

1. Cada frente é uma **branch pequena**: `cursor/etapa-N-...` ou `claude/etapa-N-...`.
2. Quem termina escreve **como testar** na descrição da branch (ou do Pull Request).
3. A Vanessa testa (`git fetch`, `git switch nome-da-branch`, `npm run dev`) e aprova.
4. Aprovada, a branch entra no `main`. **Toda branch nova parte do `main` atualizado.**
5. A Vanessa leva os arquivos aprovados para o repositório `isac-conecta-pi`.

## Quem mexe em quê

> **Desde 27/out/2026, todas as frentes são da Vanessa** (com a ajuda do Claude). A divisão abaixo fica como histórico de como o projeto começou.

Para não haver conflito, cada um mexe só nas suas pastas. Precisa mexer na pasta do outro? Anote aqui e avise a Vanessa.

| Frente | Pastas e arquivos |
|---|---|
| **Cursor:** telas e navegação | `src/pages/`, `src/components/`, `src/contexto/`, `src/hooks/`, `src/styles/`, `src/App.jsx`, `src/main.jsx`, `public/` |
| **Claude:** banco, IA e motion | `supabase/` (migrations, seed, testes, Edge Functions), `src/components/motion/`, `docs/exemplos-ia.md` |
| **Combinado antes de mexer** | `src/services/` (quem fizer a etapa avisa), `src/utils/`, `package.json` (dependência nova é combinada antes) |
| **Os dois, com cuidado** | `docs/` (cada um marca só os itens da própria etapa no `08-etapas.md`) |

## Frentes

| Etapa | Frente | Quem | Branch | Status |
|---|---|---|---|---|
| 0 e 1 | Preparação e base visual | Cursor | `cursor/etapa-0-preparacao-0eac` | No `main` |
| 2 | Vitrine e Detalhe com dados falsos | Cursor | `cursor/etapa-2-vitrine-dados-falsos-0eac` | No `main` |
| 3 | Rotas e perfis | Cursor | `cursor/etapa-3-rotas-e-perfis` | No `main` |
| 4 | Banco: tabelas, RLS, seed e testes | Claude | `claude/etapa-4-banco` | No `main` |
| 5 | Cadastro e login | Cursor | `cursor/etapa-5-cadastro-e-login` | No `main` |
| — | Design system e Vitrine desktop | Cursor | `cursor/vitrine-desktop-design-0eac` | No `main` |
| 7a | Motor de IA: Edge Function `classificar-anuncio` | Claude | `claude/etapa-7-motor-ia` | No `main` · publicada no Supabase, com a chave |
| 7m | Tela Processando com o robô e o motion + `services/ia.js` | Claude | `claude/motion-processando` | Pronta · Vanessa testa em `/demo-motion.html` |
| 7b | Telas Entrada, Revisão e Confirmação, e ligar a Processando na rota `/publicar` | Cursor | `cursor/etapa-7b-publicar-dfd0` | No `main` |
| 9c | Convites (D15): banco `005_convites.sql` e o modo convites da IA | Claude | `claude/convites` | Pronta · Vanessa roda a 005 e os testes |
| 7c | Só o que é meu (D16): `src/utils/conversaWhatsApp.js`, migration 006 e erros claros em `src/services/ia.js` | Claude | `claude/so-o-que-e-meu` | Pronta · Vanessa roda a 006 |
| 7e | Limite da IA grátis (D17): migration 007, contagem na função e aviso na tela Processando | Claude | `claude/limite-ia` | Pronta · Vanessa roda a 007 |
| 6 | Vitrine real: Vitrine e Detalhe lendo do banco, "Ver mais" e favoritos | Claude | `vitrine-real` | Pronta · Vanessa roda o `seed.sql` de novo (fotos) |
| 7d | Tela "Qual desses é você?" e WhatsApp travado na Revisão | Claude | `qual-desses-e-voce` | Pronta |
| 8 | Meus anúncios: lista por status, retorno da moderação, editar, encerrar e excluir | Claude | `meus-anuncios` | Pronta |
| 9f | Fotos com WebP: Storage, otimizar no celular, Revisão, Editar e Análise (migration 009) | Claude | `fotos-webp` | Pronta · Vanessa roda a 009 |
| 9c | Usuários e Categorias: buscar, avisar, suspender e reativar; ligar, desligar e ordenar (migration 011) | Claude | `usuarios-categorias` | Pronta · Vanessa roda a 011 |
| 9b | Denúncias: botão no Detalhe, lista da equipe com Manter e Retirar, RN09 por contas (migration 010) | Claude | `denuncias` | Pronta · Vanessa roda a 010 |
| 9a | Moderação: Entrar da equipe, Fila, Análise e folha de Motivo (migration 008) | Claude | `moderacao` | Pronta · Vanessa roda a 008 e vira moderadora |
| 11 | Painel de impacto: números somados, barra da meta e categorias (migration 014) | Claude | `painel-impacto` | Pronta · Vanessa roda a 014 |
| 9g | Foto de perfil (morador, comércio e equipe), com a equipe removendo foto imprópria (migration 013) | Claude | `foto-perfil` | Pronta · Vanessa roda a 013 |
| 10a | Área do comércio: planos, contratar destaque (Pix simulado), selo Verificado e a tela Selos e destaques da equipe (migration 012) | Claude | `comercio` | Pronta · Vanessa roda a 012 |
| 9d | Telas dos convites: Importar o grupo, Fila de convites e `/convite/:codigo` | Claude | `convites` | Pronta · usa a 005 (já rodada) |
| — | Página inicial do celular (Figma "Home completa"), menu lateral ☰ e acessibilidade | Claude | `claude/home-celular-menu` | No `main` |
| — | Como funciona em passos, perguntas frequentes, rodapé em todas as páginas e sem perfil de teste | Claude | `claude/home-passos-rodape` | Pronta · Vanessa testa |
| — | Páginas legais desktop (Termos, Política e Termo de Destaque v1.1), igual ao Figma de 07/nov | Claude | `claude/paginas-legais-desktop` | Pronta · Vanessa testa |
| — | Motion "Confirmar o WhatsApp" no aviso do `/publicar` (canvas responsivo: celular → envelope → bairro → cartão do Instituto ISAC → sucesso; formato largo no computador) | Claude | `claude/motion-confirmar-whatsapp` | Pronta · Vanessa testa em `/demo-confirmacao.html` |
| — | Recuperar a senha, etapas 1 a 3 (D25): banco (018), Edge Function `recuperar-senha` e as telas (código no cadastro e no Meus dados, tela "Esqueci minha senha"). Falta só a camada 2: senha provisória da equipe | Claude | PR #79, PR #80 e `claude/recuperar-senha-etapa3` | Etapas 1 e 2 no `main` (018 rodada, função no ar) · etapa 3 pronta, Vanessa testa |
| — | Senha provisória pela equipe (D25, camada 2), partes 1 a 3: migration 020 (rodada, 12 testes OK), Edge Function `senha-provisoria` (publicada) e o botão "Gerar senha provisória" em Usuários | Vanessa | `senha-provisoria` | Pronta · Vanessa testa a tela |
| — | Busca sem acento ("fogao" acha "Fogão"): migration 019, coluna `busca_texto` e a busca da vitrine | Vanessa | `busca-sem-acento` | Pronta · Vanessa roda a 019 e os testes |

## Combinados entre as frentes

- **Cadastro (Etapa 5):** o `signUp` manda `nome`, `bairro`, `aceitou_termos: true` e `versao_termos: '1.0'` em `options.data`. O telefone vai só no e-mail técnico `TELEFONE@tel.isacconecta.app`. Quem fala com o Supabase é `src/services/auth.js`. Exemplo em [supabase/GUIA-BANCO.md](../supabase/GUIA-BANCO.md).
- **Papel de quem está logado:** vem de `perfis_privados.papel` (não de `perfis`).
- **Vitrine real (Etapa 6):** "Em destaque" = `anuncios.destaque_ate > agora`. O apelido e o selo vêm de `perfis(nome, verificado)`.
- **Motion:** os componentes animados ficam em `src/components/motion/`. A tela só importa e usa. Como usar a `<ProcessandoIA />`: [src/components/motion/README.md](../src/components/motion/README.md).
- **IA (Etapa 7):** o front chama `classificarTexto(texto)` em `src/services/ia.js` (já existe, feito pela frente do Claude), que invoca a função `classificar-anuncio` e devolve `{ resultado, erro }`. O formato da resposta está em [supabase/GUIA-IA.md](../supabase/GUIA-IA.md).
- **Publicar (Etapa 7b):** quem grava é `criarAnuncios` em `src/services/anuncios.js`. O anúncio nasce `pendente`. O texto original vai em `anuncio_texto_original`. O alerta é enviado para `anuncio_alerta_ia`; o banco da etapa 4 recusa essa gravação vinda do morador (só a função do servidor pode gravar o alerta), e o anúncio segue para a moderação mesmo assim.
