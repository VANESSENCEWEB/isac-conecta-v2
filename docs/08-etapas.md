# 08 · Etapas de construção

**Como usar este arquivo:**
- Faça **uma etapa por vez**, na ordem.
- Cada etapa tem um objetivo, o que você vai aprender, as tarefas e o critério de "pronto quando".
- Marque `[x]` quando terminar e faça um commit no fim de cada etapa.
- **Etapas 0 a 9 = MVP.** As etapas 10 a 12 são o nível 2 e a entrega final.

---

## Etapa 0 · Preparação
**Objetivo:** ter tudo instalado e as contas prontas.
**Você aprende:** o que é Node, npm, Vite e variáveis de ambiente.

- [x] Instalar o Node.js LTS e conferir com `node -v`
- [x] Criar o projeto: `npm create vite@latest . -- --template react`, depois `npm install` e `npm run dev`
- [x] Criar o projeto no Supabase (região São Paulo) e anotar a URL e a chave anon
- [x] Criar o `.env` a partir do `.env.example` e conferir que o `.env` aparece no `.gitignore`
- [x] Instalar `@supabase/supabase-js` e `react-router-dom`
- [x] Criar `src/lib/supabase.js` (o cliente)

**Pronto quando:** `npm run dev` abre a página do Vite, e o `git status` **não** mostra o `.env`.

---

## Etapa 1 · Base visual
**Objetivo:** o projeto com a cara do Figma.
**Você aprende:** componentes, props e variáveis CSS.

- [x] `src/styles/tokens.css` com os tokens do [06](06-telas-e-design.md)
- [x] Fontes Bricolage Grotesque e DM Sans (Google Fonts)
- [x] Componentes `Botao`, `SeloStatus`, `ChipOrdenacao`, `ChipFiltro`, `Alerta`
- [x] Página `/componentes` (só para desenvolvimento) mostrando todas as variações lado a lado

**Pronto quando:** a página `/componentes` parece a página Componentes do Figma.

---

## Etapa 2 · Vitrine e Detalhe com dados falsos
**Objetivo:** as telas principais funcionando sem banco.
**Você aprende:** listas com `.map()`, `useState`, filtros em JavaScript.

- [x] `src/dados/anunciosFalsos.js` com uns 10 anúncios iguais aos do Figma
- [x] Componentes `Cabecalho`, `Categoria`, `CardAnuncio`, `NavegacaoInferior`
- [x] Tela Vitrine: categorias, Em destaque, Perto de você, ordenação
- [x] Busca por palavra e filtro por categoria funcionando nos dados falsos
- [x] Tela Detalhe, com o botão de WhatsApp
- [x] Estados: carregando, sem resultados e erro

**Pronto quando:** dá para navegar Vitrine → Detalhe → voltar, filtrando e buscando.

---

## Etapa 3 · Rotas e perfis
**Objetivo:** cada perfil vê a sua navegação.
**Você aprende:** React Router, contexto e rota protegida.

- [x] Rotas do [03](03-arquitetura.md) com React Router
- [x] `useSessao()` (por enquanto com um seletor de perfil "falso" para testar)
- [x] `NavegacaoInferior` mudando conforme o perfil
- [x] `<RotaProtegida>` e a tela "Entre para publicar"
- [x] Termos e Política como páginas

**Pronto quando:** ao trocar o perfil falso, a barra de baixo e o acesso às rotas mudam.

---

## Etapa 4 · Banco de dados
**Objetivo:** dados reais no Supabase, protegidos.
**Você aprende:** tabelas, relacionamentos e RLS.

- [x] `supabase/migrations/001_tabelas.sql` (tabelas do [04](04-banco-de-dados.md))
- [x] `002_funcoes_e_gatilhos.sql` e `003_rls.sql` (todas as regras)
- [x] `004_funcoes_fora_da_api.sql` (funções de apoio fora da API)
- [x] `seed.sql` com os dados da demo
- [x] `supabase/testes/rls_testes.sql`: 31 testes de segurança (rodam no SQL Editor)
- [x] Rodar no SQL Editor do Supabase (passo a passo em [supabase/GUIA-BANCO.md](../supabase/GUIA-BANCO.md))
- [ ] Testar as regras de segurança do [07](07-seguranca-e-lgpd.md) (seção Banco)

**Pronto quando:** pela chave anon só aparecem os anúncios `ativo`, e o Security Advisor não mostra erros.

---

## Etapa 5 · Cadastro e login
**Objetivo:** contas reais com telefone e senha.
**Você aprende:** autenticação e sessão.

- [x] `services/auth.js`: `cadastrar`, `entrar`, `sair` (o truque do e-mail técnico do [04](04-banco-de-dados.md))
- [x] Gatilho que cria o `perfis` com `aceitou_termos_em` e `versao_termos` (já está no banco, em `supabase/migrations/002_funcoes_e_gatilhos.sql`; o front não cria de novo)
- [x] Telas Entrar e Cadastro, com validação e mensagens de erro claras
- [x] `useSessao()` real, com o papel vindo de `perfis_privados`

**Pronto quando:** dá para cadastrar, sair, entrar de novo, e o perfil aparece certo.

---

## Etapa 6 · Vitrine real
**Objetivo:** a Vitrine lendo do banco.
**Você aprende:** consultas com filtros, paginação e `useEffect`.

- [x] `services/anuncios.js`: `buscarAnuncios({ busca, categoria, bairro, ordem, pagina })`, `buscarDestaques`, `buscarAnuncio` e `listarBairros`
- [x] Trocar os dados falsos pelos reais na Vitrine e no Detalhe (`src/utils/converterAnuncio.js` faz a ponte, com 6 testes)
- [x] "Ver mais anúncios" (20 por vez)
- [x] Favoritos (só logado): `services/favoritos.js`, gravando na tabela `favoritos`
- [x] Fotos da demo no `seed.sql` (caminhos de `public/fotos`)

> A ordem "Mais perto" e o filtro de distância saíram por enquanto: os anúncios ainda não guardam a localização. Eles voltam com o "Perto de mim".

**Pronto quando:** a Vitrine mostra os anúncios do `seed`, e os filtros funcionam no banco.

---

## Etapa 7 · Publicar com IA ⭐ (o coração do projeto)
**Objetivo:** do texto bagunçado ao anúncio na moderação.
**Você aprende:** Edge Functions, chamar uma API de IA e validar JSON.

- [x] Edge Function `classificar-anuncio` (ver [05](05-motor-de-ia.md) e [supabase/GUIA-IA.md](../supabase/GUIA-IA.md)), com o motor local de plano B, as conversas ignoradas, o modo "é anúncio", o formato real do iPhone, o modo convites e 46 testes
- [x] *Secret* `LLM_API_KEY` configurado no Supabase (**não** no `.env` do front)
- [x] Tela Processando com o robô e o motion (`src/components/motion/`) e o serviço `src/services/ia.js`
- [x] Telas Entrada (colar texto e importar `.txt`), Revisão e Confirmação, ligadas à Processando
- [x] Gravar como `pendente`, com o aceite de responsabilidade
- [x] Só o que é meu (D16): leitura dos autores do `.txt` (`src/utils/conversaWhatsApp.js`) e WhatsApp da conta no banco (migration 006)
- [x] Tela "Qual desses é você?" (`src/pages/publicar/EscolherAutor.jsx`, com a sugestão "Parece ser você") e WhatsApp travado na Revisão
- [x] `docs/exemplos-ia.md` com 21 mensagens de teste

**Pronto quando:** colar 3 mensagens gera os cards certos e eles aparecem como Pendente em Meus anúncios.

---

## Etapa 8 · Meus anúncios
**Objetivo:** o morador acompanha e corrige o que publicou.

- [x] Lista por status, com o `SeloStatus` e filtros (`src/pages/morador/MeusAnuncios.jsx`)
- [x] Retorno Ajuste e Recusado, com o motivo e a mensagem (`MeuAnuncio.jsx`)
- [x] Editar (volta para `pendente`), Encerrar e Excluir com confirmação (`EditarAnuncio.jsx`, `services/meusAnuncios.js`, 8 testes em `supabase/testes/meus_anuncios_testes.sql`)
- [x] Perfil: sair
- [x] Perfil novo (`src/pages/Perfil.jsx` e `src/pages/perfil/`): resumo, salvos, vistos e contatos (só no aparelho), meus dados, trocar senha e ajuda; menu lateral no computador e faixa no celular, e um menu diferente para a equipe
- [x] "Acha que foi um engano?": fala com o ISAC pelo WhatsApp ou e-mail (`VITE_ISAC_WHATSAPP` e `VITE_ISAC_EMAIL`)
- [ ] Perfil: excluir a conta (precisa de uma Edge Function com a chave de servidor, porque o navegador não pode apagar o login)

**Pronto quando:** o ciclo pendente → ajuste → editar → pendente funciona.

---

## Etapa 9 · Moderação
**Objetivo:** a equipe do ISAC decide o que vai ao ar.

- [x] Entrar da equipe (confere `papel = moderador`): `src/pages/equipe/EntrarEquipe.jsx`
- [x] Mensagens prontas e educadas para cada motivo na folha (`MODELOS_DE_MENSAGEM` em `src/utils/decisaoModeracao.js`)
- [x] Fila, Análise e a folha de Motivo (com gravação no `moderacao_log`): `migrations/008_moderar_anuncio.sql`, com 8 testes, e as telas em `src/pages/equipe/`
- [x] Denúncias (D20): botão "Denunciar anúncio" no Detalhe, com motivos da lista (funciona sem conta); função `denunciar_anuncio` contra abuso (uma por conta, limite para visitantes, nada do próprio anúncio)
- [x] Lista de Denúncias da equipe (`/equipe/denuncias`): anúncios agrupados, motivos e o que as pessoas escreveram; **Manter no ar** ou **Retirar do ar** (com a mensagem pronta do motivo)
- [x] RN09: 3 denúncias abertas de **contas diferentes** tiram o anúncio do ar sozinho (`migrations/010_denuncias.sql`, com 10 testes)
- [x] Usuários (`/equipe/usuarios`): buscar por nome ou telefone, filtrar (suspensas, comércio, equipe), avisar pelo WhatsApp do ISAC, suspender com prazo e motivo, reativar (`migrations/011_usuarios_e_categorias.sql`, com 12 testes)
- [x] A conta suspensa vê o aviso com a data e o motivo no Publicar (RN10)
- [x] Categorias (`/equipe/categorias`): ligar, desligar e mudar a ordem da vitrine (D21)
- [ ] Criar categoria nova pela tela (precisa de ícone e cor; por enquanto entra pelo código)
- [x] Banco dos convites (D15): `migrations/005_convites.sql`, com 25 testes
- [x] Convites: Importar o grupo (cola ou .txt, lido em partes pela IA no modo convites), Fila de convites com o botão Convidar (abre o WhatsApp do ISAC com a mensagem e o SAIR), descartar e registrar SAIR (`src/pages/equipe/ImportarConvites.jsx` e `FilaConvites.jsx`)
- [x] Tela `/convite/:codigo`: ver o anúncio, Entrar e publicar (volta para o convite depois do login), ou Não quero (`src/pages/visitante/ConviteAberto.jsx`)
- [x] Convite personalizado: o nome aparece só depois de entrar com o telefone certo; depois do Publicar, o mesmo link mostra "Aguardando revisão do ISAC" ou "Publicado na vitrine", tem o Compartilhar no grupo do WhatsApp e a caixa do comércio com "Agora não". Quem abre o link compartilhado só vê o que já está publicado (`migrations/015_acompanhar_convite.sql`, com 12 testes, e `ConviteAcompanhar.jsx`). A mensagem do Convidar leva o título do anúncio

- [x] Perfil da equipe no novo layout do Figma ("Perfil da equipe" e "· Desktop redesign"): menu na lateral com Sair no computador; no celular, atalhos e "Minha conta" com Sair (`src/pages/perfil/PerfilEquipe.jsx`)
- [x] Navegação da equipe: botão Voltar nas telas internas, "Quem publicou" abre a página da conta (`/equipe/usuarios/:id`, com os anúncios dela) e a barra de baixo igual à dos outros perfis (Vitrine, Fila, + Importar o grupo, Denúncias, Perfil)

**Pronto quando:** um anúncio aprovado aparece na Vitrine, e um recusado mostra o motivo para o dono.

🎯 **Aqui o MVP está completo.**

---

## Etapa 9f · Fotos com WebP
- [x] Escolher até 4 fotos na Revisão e no Editar; o celular reduz para 1280 px e converte para WebP antes de enviar (`src/utils/otimizarFoto.js`, `src/components/SeletorFotos.jsx`, `src/services/fotos.js`)
- [x] Supabase Storage com limite de 1 MB e só WebP ou JPEG; cada pessoa só mexe na própria pasta (`migrations/009_fotos.sql`)
- [x] **Foto obrigatória em produtos e imóveis (D19)**: o app pede a foto e o banco só aprova com foto
- [x] Foto nova ou removida num anúncio no ar volta para a análise
- [x] A moderação vê todas as fotos na Análise, e tem o motivo "Falta foto"
- [x] Foto de perfil para morador, comércio e equipe (D23): em Meus dados, quadrada 400 × 400 em WebP; aparece no Perfil, no Detalhe do comércio verificado e na lista de Usuários, onde a equipe remove foto imprópria (`migrations/013_foto_de_perfil.sql`, com 8 testes)

## Etapa 10 · Comércio (nível 2)
- [x] Área do comércio (`/negocio`): planos Grátis × Destaque (Semanal R$ 15, Mensal R$ 30, D22), status dos destaques, histórico, comprovante de teste e Renovar
- [x] Contratar destaque (`/negocio/destaque`): anúncio, plano, resumo, Pix **simulado** com o selo "Ambiente de teste" e o aceite obrigatório; nasce "Em análise" (`migrations/012_comercio.sql`, com 18 testes)
- [x] Pedir e acompanhar o selo (`/negocio/selo`, também no Perfil do morador como "Tenho um comércio"); aprovado, a conta vira comércio
- [x] Tela da equipe Selos e destaques (`/equipe/selos`): aprovar ou recusar selos; aprovar, recusar ou retirar destaques na hora (RN06)
- [x] Card e Detalhe com o selo "Destaque" e "Verificado"
- [x] Página do Termo de Destaque (`/termo-destaque`, terceira aba das Regras), com planos, pagamento simulado, análise, retirada e o que o ISAC não garante; o aceite do Contratar destaque abre ela numa aba nova
- [ ] **Melhorar com IA** (D17, só Plano Comércio): a IA sugere título, descrição e o que falta; a pessoa vê o antes e o depois e escolhe o que aceita

## Etapa 11 · Painel de impacto (nível 2)
- [x] Os números somados numa função do banco que só a equipe chama (`migrations/014_painel_de_impacto.sql`, com 6 testes). É função, e não *view*, porque a função confere quem pergunta
- [x] Tela do Painel (`/equipe/painel`) com a barra até R$ 2.000, quantos comércios no Mensal faltam para a meta e as categorias com mais anúncios no ar. Sem nenhum dado pessoal
- [ ] "Categorias mais procuradas" de verdade (precisaria contar buscas; hoje usa os anúncios no ar)

## Página inicial
- [x] Página inicial para quem chega sem conta (`/`): no topo, o "grupo ao vivo" (as mensagens chegam, a IA lê, as conversas somem e as vendas viram anúncios, com alerta de golpe), com botão de pausar e versão parada para quem pede menos movimento (`src/pages/visitante/GrupoAoVivo.jsx`); depois Como funciona, categorias (abrem a vitrine filtrada), para quem é, chamada para criar conta e rodapé com os textos legais. Quem entrou na conta vai direto para a vitrine. A vitrine também fica em `/vitrine`. Título e descrição para o Google (`index.html`)

- [x] Página inicial no celular igual ao Figma "▶ Início · Home completa" (04/nov): a primeira tela cabe sem rolar (busca que digita "Buscar produtos / imóveis / serviços / vagas", com borda dourada que brilha no hover; foto; título; categorias passando sozinhas; Explorar meu bairro e Já tenho conta). No cabeçalho, o selo "Perto de você · até 10 km" com o pin 3D pulando. No computador o topo continua o mesmo (`src/pages/visitante/InicioCelular.jsx`, `BuscaAnimada.jsx`, `CarrosselCategorias.jsx`)
- [x] Menu lateral (botão ☰) em todas as telas, igual ao Figma "Menu · Visitante · v2": Entrar e Criar conta (ou Meu perfil), Explorar, Ajuda, Acessibilidade (Texto maior, Alto contraste, Menos animação, salvas no aparelho), redes do ISAC e "Sou da equipe ISAC · entrar". Fecha com X, Esc ou tocando fora; o Tab não escapa do menu (`src/components/MenuLateral.jsx`, `src/utils/acessibilidade.js`)
- [x] Folha de Filtros que sobe de baixo (Categoria, Bairro e Ordenar por, com Limpar e Ver anúncios), na busca da página inicial e na vitrine, no lugar do quadro "Onde buscar" (`src/components/FolhaFiltros.jsx`)
- [x] Página inicial no celular, ajustes de 04/nov: tudo alinhado na margem de 20 px (inclusive o desenho do logo), setas ‹ › nas categorias fora dos ícones, etapas do card verde acendendo uma por vez e o anúncio entrando no lugar da mensagem (sem sobrepor), menu com as páginas primeiro e Entrar embaixo
- [x] Rodapé verde em todas as páginas, por seção (Explorar, Ajuda, Legal), com o aviso de responsabilidade (`src/components/Rodape.jsx`)
- [x] Como funciona em 4 passos ligados por uma linha, acendendo conforme a página rola (`PassosComoFunciona.jsx`), Perguntas frequentes em acordeão (`PerguntasFrequentes.jsx`) e chamada final com os motivos; sem botões repetidos
- [x] Sem a faixa de "perfil de teste": o papel vem só da conta de verdade
- [x] Grupo ao vivo com tamanho fixo (4 mensagens, cada uma numa vaga de altura fixa; a conversa vira o aviso "Só conversa"), sem a página "pular"; primeira tela do celular ocupando a altura visível, sem a próxima seção aparecer cortada
- [x] Requisito "pesquisa e filtros por categoria, localização e palavra-chave": a folha de Filtros ganhou o campo Palavra-chave (a mesma busca do topo, no título e na descrição), junto de Categoria, Bairro e Ordenar
- [x] Categorias da página inicial com círculo de "vidro" claro tingido da cor da categoria (ícone 3D bem visível)
- [x] Cabeçalho do celular igual em todas as telas (logo, "Perto de você", ☰ e a busca animada), preso ao rolar; conferido nas 13 telas do visitante, todas com a barra de baixo (Início, Buscar, Anunciar, Salvos, Entrar) e o rodapé
- [x] Auditoria de SEO e acessibilidade (04/nov): imagem de compartilhamento 1200×630 com endereço completo (`public/og/isac-conecta.jpg`), og:url, Twitter cards e canonical; `robots.txt` e `sitemap.xml`; conteúdo de texto dentro do `#root` para robôs; descrição com até 160 caracteres; letras de leitura com no mínimo 12 px (11 px só em etiquetas); um H1 só por página (`src/hooks/useTelaLarga.js` monta só o topo do celular ou só o do computador); títulos do rodapé como texto, não H2; preço do destaque escrito igual em todo lugar (R$ 15 por semana ou R$ 30 por mês)
- [x] Páginas legais no formato do Figma desktop (07/nov): Termos de uso, Política de privacidade e Termo de Destaque na versão 1.1, sem aviso de rascunho nem de teste e sem campos em colchetes. No computador: abas, índice "Nesta página" preso ao rolar (acende a seção que está sendo lida), documento num cartão branco, tabelas de verdade, quadros amarelos de atenção e planos em cartões; no celular, uma coluna e as tabelas viram cartões. Os textos ficam em `src/dados/textosLegais.js` e o cadastro guarda a versão 1.1 (`src/services/auth.js`). A tela Contratar destaque continua com o selo "Ambiente de teste" e o Pix simulado
- [x] Detalhe (10/nov): selo "Anunciante verificado" azul com texto branco (`--cor-verificado-azul`, contraste AA), nome do anunciante menor e, no computador, a foto presa ao rolar para antes da barra de preço (não passa mais por cima dela)
- [x] Padrão do topo no computador (10/nov): todos os botões com 44 px, pílula, texto 14 px negrito e o mesmo espaço interno; a busca de todas as páginas mostra a dica animada ("Buscar produtos / imóveis / serviços / vagas"), parada para quem pediu menos movimento
- [x] "Entre para publicar" e "Entre para ver seus salvos" no computador (10/nov): cartão verde e texto lado a lado
- [x] Convite "Entre para publicar" persuasivo (10/nov): título "Seu anúncio merece mais que 5 minutos de fama.", três benefícios (IA, você revisa, conferido de graça) e o celular animado do grupo (`src/pages/convite/CelularDoGrupo.jsx`): o anúncio é empurrado pela conversa, aparece "Some da tela em minutos" e entra o cartão "No ar no ISAC Conecta". Botão de pausar; parado para quem pediu menos movimento. A versão de Salvos ganhou textos próprios
- [x] Confirmar telefone · Etapa 1 (10/nov, D24): migration 017 (código guardado como hash, vale 24 horas, 5 tentativas, 1 código por minuto; só a equipe confirma; só cria anúncio com telefone confirmado), testes em `supabase/testes/confirmar_telefone_testes.sql` e os contatos do ISAC lidos todos de VITE_ISAC_WHATSAPP / VITE_ISAC_EMAIL
- [x] Confirmar telefone · Etapa 2 (11/nov): tela `/confirmar-telefone` (`src/pages/ConfirmarTelefone.jsx`): gera o código, mostra em dois blocos, abre o WhatsApp do ISAC com a mensagem pronta (texto codificado), "Já enviei, conferir" e confere sozinha quando a pessoa volta para a aba; já confirmado → Continuar. No Publicar, quem não confirmou vê o aviso no lugar do passo 1 (`AvisoConfirmarTelefone.jsx`). O código passou a valer 24 horas (quem confere é um voluntário)
- [x] Confirmar telefone · Etapa 3 (11/nov): tela da equipe `/equipe/telefones` (`src/pages/equipe/ConfirmarWhatsapp.jsx`, atalho "Confirmar WhatsApp" no Perfil da equipe): cola o número de quem mandou (aceita +55) e o código ou a mensagem inteira (o app acha o código), chama `confirmar_telefone`, mostra o erro em frase simples e, se deu certo, o botão "Avisar no WhatsApp". Em Usuários, cada conta mostra "WhatsApp confirmado" ou "ainda não confirmado" (some sozinho se a 017 ainda não rodou). O aviso ficou em Usuários, não na fila: depois da 017, só entra na fila anúncio de quem já confirmou
- [x] Motion "Confirmar o WhatsApp" (11/nov): o celular animado do aviso do `/publicar` foi trocado pelo motion de 10 s (`src/components/motion/FluxoConfirmacao.jsx`): a mensagem com o código vira um envelope, viaja pelo bairro e chega na equipe do ISAC ("Confirmado!"), terminando em "WhatsApp confirmado · Pronto para anunciar". Canvas com proporção 9:10, igual no celular e no computador; cores vindas dos tokens (novos `--ilus-*`); botão de pausar; "menos movimento" mostra só a cena final; só anima quando visível. Lógica testada em `fluxoConfirmacao/linhaDoTempo.test.js`. Demo sem login: `/demo-confirmacao.html`. O `CelularConfirmacao.jsx` antigo ficou sem uso
- [x] Motion "Confirmar o WhatsApp", ajuste (11/nov): no lugar das três bonequinhas, o envelope chega no cartão do **Instituto ISAC** (cai na caixa de entrada, o código é conferido e vira "Verificado pelo ISAC"), o que passa mais credibilidade. No computador o layout agora é o motion **largo em cima** (banner 2,2:1) e só título, uma frase, os 3 passos e o botão embaixo; no celular continua igual. A história passou de 10 s para 11,2 s. Dois formatos em `linhaDoTempo.js`; `equipe.js` foi trocado por `instituto.js`
- [x] Recuperar a senha, etapa 1 de 3 (D25): o banco. `migrations/018_codigo_de_recuperacao.sql` cria o código de recuperação (12 caracteres, só o hash guardado), com 20 testes em `testes/codigo_recuperacao_testes.sql`. Etapa 2: a Edge Function `recuperar-senha` (`supabase/functions/recuperar-senha/`, com 10 testes) confere o código, troca a senha e entrega um código novo.
- [x] Recuperar a senha, etapa 3 de 3 (D25): as telas. No fim do cadastro aparece "Anote seu código" (só uma vez, com botão de copiar e a caixa "Já anotei"); em Perfil → Meus dados, o bloco "Código de recuperação" gera ou troca o código (`CodigoNoPerfil.jsx`, o antigo para de valer); o link "Esqueci minha senha" do Entrar abre `/recuperar-senha` (`RecuperarSenha.jsx`: telefone + código + senha nova → Edge Function → mostra o código NOVO para anotar). Funções em `src/services/auth.js`, textos e máscara em `src/utils/codigoRecuperacao.js` (4 testes). No computador (11/nov), as três telas (anotar o código, esqueci minha senha, código novo) usam o mesmo padrão do Cadastro: coluna à esquerda e painel verde à direita (`PainelConta`, textos em `pages/conta/itensDosPaineis.js`); a caixinha "Sem o código?" tem o ícone ao lado (`conta__nota--lado`). Falta a camada 2 do D25: o botão "Gerar senha provisória" da equipe em `/equipe/usuarios`
- [x] Recuperar a senha, camada 2 de 2 (D25): senha provisória gerada pela equipe, em 3 partes. **Parte 1 (banco):** `migrations/020_senha_provisoria.sql` cria o registro `senhas_provisorias_log` (quem gerou, para quem e quando; nunca a senha) e as funções `autorizar_senha_provisoria` (a equipe, com o próprio login; ninguém gera para si nem para outra pessoa da equipe; 1 minuto entre duas) e `registrar_senha_provisoria` (só a Edge Function; apaga o código de recuperação antigo); 12 testes em `supabase/testes/senha_provisoria_testes.sql`. **Parte 2 (Edge Function):** `supabase/functions/senha-provisoria/` confere o login da equipe no banco, sorteia uma senha de 10 caracteres (letras e números fáceis de ler), troca na conta, registra e devolve a senha uma única vez, com 11 testes (`node --test --experimental-strip-types "supabase/functions/senha-provisoria/testes/*.test.ts"`). **Parte 3 (tela):** botão "Gerar senha provisória" no card da conta, em `/equipe/usuarios` e em `/equipe/usuarios/:id` (`src/pages/equipe/SenhaProvisoria.jsx`): a equipe confirma que a mensagem veio do WhatsApp da conta, a senha aparece uma vez com "Copiar senha" e "Mandar pelo WhatsApp" (`linkDaSenhaProvisoria` em `src/utils/contas.js`). A senha vive só na memória da tela. Some para contas da equipe
- [x] Busca sem diferenciar acento (17/nov): `migrations/019_busca_sem_acento.sql` cria a função `privado.sem_acento`, a coluna `anuncios.busca_texto` (o banco preenche sozinho, título + descrição sem acento) e um índice; a vitrine procura nela com o texto digitado também sem acento (`tirarAcentos` em `src/utils/converterAnuncio.js`). Testes em `supabase/testes/busca_sem_acento_testes.sql` (6 testes) e 1 teste em `converterAnuncio.test.js`
- [x] Motion "Chave reserva" no Esqueci minha senha (25/nov, só no computador): no lugar do painel verde, o mesmo quadro da animação do Entrar conta a recuperação em 4 fases (o código é digitado → vai até o cadeado e é conferido → o cadeado abre, "Senha nova criada" → nasce um código novo para anotar, "O antigo deixou de valer"), com os 3 passos embaixo acendendo junto. Botão de pausar (44 px) e "menos movimento" mostra o fim, parado. Componente `src/components/entrar/ChaveReserva.jsx`; tempos e fases em `src/utils/cicloDaChave.js` (6 testes). Códigos inventados
- [x] Lista vazia e texto provisório (25/nov): na vitrine, quando a categoria (ou o bairro) não tem anúncio e a pessoa não digitou busca, aparece "Ainda não tem anúncio em Imóveis" com o botão **Anunciar grátis** (e "Limpar filtros" se houver bairro escolhido); com busca, continua "Nenhum anúncio encontrado". Regra em `src/utils/listaVazia.js` (5 testes). O conteúdo provisório do `index.html` (o que robôs de busca e quem está sem JavaScript leem) ganhou "Anunciar grátis", os links das categorias e as páginas legais
- [ ] Preencher os contatos oficiais do ISAC (WhatsApp, Instagram, e-mail) em `src/dados/contatosIsac.js`: enquanto estiverem vazios, os ícones não aparecem no menu

## Etapa 12 · Entrega
- [ ] Rodar todo o [07](07-seguranca-e-lgpd.md) e o [09](09-testes-e-demo.md)
- [ ] Publicar na Vercel (variáveis configuradas no painel da Vercel)
- [ ] Ensaiar o roteiro da demo
