# Histórico do desenvolvimento

Este documento conta, em ordem, **como o ISAC Conecta foi construído**: quais etapas e entregas aconteceram, e quando. Os dados vêm do próprio Git (commits e pull requests) e foram conferidos em 01/12/2026.

## Em números

| | |
|---|---|
| Período | 19/10/2026 a 01/12/2026 |
| Commits | 302 |
| Dias com commits | 18 |
| Pull requests mesclados | 66 |
| Commits por autor no Git | Vanessa Lima 273, Cursor Agent 26, Claude 3 |
| Tag de versão | `v0.9.0` |

O uso de IA como ferramenta de trabalho está explicado no README, na seção **"Como a IA foi usada no desenvolvimento"**, e as decisões de produto estão em [docs/10-decisoes.md](10-decisoes.md).

## Como ler este histórico

- **Cada entrega é uma branch e um pull request (PR).** Depois do merge a branch foi apagada, mas o PR continua guardado no GitHub, com os commits, a data e a conversa. Para ver: **Pull requests → Closed**.
- As etapas (0 a 12) estão descritas em [docs/08-etapas.md](08-etapas.md).
- No terminal, `git log --oneline --graph --first-parent` mostra a linha principal, e `git log --merges --oneline` lista os merges.

## Fase 1: etapas 0 a 7 e o motor de IA (20 a 22/out)

| PR | Data | Branch | O que entrou |
|---|---|---|---|
| #1 | 20/10 | cursor/etapa-0-preparacao-0eac | Etapa 0: preparação do projeto |
| #3 | 20/10 | cursor/etapa-2-vitrine-dados-falsos-0eac | Etapa 2: vitrine e detalhe com dados falsos |
| #4 | 20/10 | etapa-4-banco | Etapa 4: banco de dados (migrations) |
| #5 | 20/10 | cursor/etapa-3-rotas-e-perfis | Etapa 3: rotas e perfis |
| #6 | 21/10 | etapa-7-motor-ia | Etapa 7: motor de IA |
| #7 | 21/10 | cursor/etapa-5-cadastro-e-login | Etapa 5: cadastro e login |
| #8 | 21/10 | cursor/vitrine-desktop-design-0eac | Vitrine no computador |
| #9 | 21/10 | cadastro-validacao-ao-vivo | Validação ao vivo no cadastro |
| #10 | 21/10 | motion-processando | Animação da tela "Processando" |
| #11 | 21/10 | convites | Convites |
| #12 | 21/10 | etapa-7b-publicar-dfd0 | Etapa 7: publicar com IA |
| #13 | 21/10 | so-o-que-e-meu | Ajuste "só o que é meu" |
| #14 | 21/10 | motion-botao-publicar | Botão "Revisar e publicar" |
| #15 | 21/10 | claude/limite-ia | Decisão D17: limite justo da IA gratuita |
| #16 | 21/10 | readme | README de portfólio |
| #17 | 22/10 | readme-gif | GIF animado da capa |

## Fase 2: comércio, navegação e página inicial (24 a 28/out)

| PR | Data | Branch | O que entrou |
|---|---|---|---|
| #23 | 24/10 | mensagens-de-erro | Mensagens de erro que explicam por que a vitrine não carregou |
| #31 | 28/10 | convites | Telas dos convites do grupo |
| #32 | 28/10 | comercio | Área do comércio com destaque e selo |
| #33 | 28/10 | perfil-equipe | Perfil da equipe no layout do Figma |
| #34 | 28/10 | foto-perfil | Foto de perfil para morador, comércio e equipe |
| #35 | 28/10 | equipe-navegacao | Navegação da equipe e próximos passos (**tag `v0.9.0`**) |
| #36 | 28/10 | painel-impacto | Painel de impacto da equipe |
| #37 | 28/10 | barra-inferior | Barra inferior igual para todos os perfis |
| #38 | 28/10 | termo-destaque | Termo do destaque |
| #39 | 28/10 | pagina-inicial | Grupo ao vivo no topo da página inicial |
| #40 | 28/10 | navegacao-nova | Navegação nova (barra superior no desktop, barra inferior com nomes) |
| #41 | 28/10 | hero-novo | Hero novo, com busca por bairro |
| #42 | 28/10 | convite-personalizado | Convite personalizado, que acompanha o anúncio |
| #43 | 28/10 | hero-ajuste | Hero igual ao mockup |
| #44 | 28/10 | ia-conversa-e-motion | IA: conversa só com fotos e tela "Processando" |
| #45 | 28/10 | ia-modelo-novo | IA: troca de modelo (o anterior foi desligado pelo provedor) |
| #46 | 28/10 | publicar-etapa-b | Publicar: versão desktop e guia do WhatsApp |
| #47 | 28/10 | escolher-anuncios | Publicar: escolher quais anúncios importar |

## Fase 3: semifinal, computador, confirmação do WhatsApp e recuperar senha (4 a 11/nov)

| PR | Data | Branch | O que entrou |
|---|---|---|---|
| #51 | 04/11 | home-celular-menu | Página inicial no celular: menu e filtros |
| #52 | 04/11 | home-passos-rodape | Passos e rodapé da página inicial |
| #53 | 04/11 | home-dobra-grupo | Grupo ao vivo fixo na primeira tela |
| #54 | 04/11 | filtro-palavra-cores | Palavra-chave nos filtros e cores das categorias |
| #55 | 04/11 | cabecalho-unico | Cabeçalho único no celular |
| #56 | 04/11 | seo-acessibilidade | Correções de SEO e acessibilidade |
| #57 | 04/11 | ajustes-home-semifinal | Ajustes da página inicial para a semifinal |
| #58 | 04/11 | ajustes-vitrine-semifinal | Ajustes da vitrine para a semifinal |
| #59 | 04/11 | galeria-de-telas | Galeria das telas do celular |
| #60 | 04/11 | ajustes-telas-equipe-perfil | Ajustes nas telas da equipe e do perfil |
| #61 | 04/11 | desktop-cabecalho-menus | Computador: cabeçalho e menus |
| #62 | 04/11 | desktop-home-e-menu | Computador: página inicial redesenhada |
| #63 | 07/11 | paginas-legais-desktop | Páginas legais no computador |
| #64 | 10/11 | detalhe-selo-e-foto | Detalhe: selo e foto |
| #65 | 10/11 | selo-verificado-menor | Selo "Anunciante verificado" menor |
| #66 | 10/11 | claude/detalhe-botao-voltar | Botão Voltar no detalhe |
| #67 | 10/11 | cabecalho-padrao-e-entre-desktop | Cabeçalho padrão e tela de entrada no computador |
| #68 | 10/11 | convite-anunciar-persuasivo | Convite para anunciar |
| #69 | 10/11 | convite-cabe-na-tela | Convite de anunciar cabe na tela do notebook |
| #70 | 10/11 | galeria-mockup | Galeria com computador, celular e mockup |
| #71 | 10/11 | contas-de-teste | Contas de teste para as fotos das telas |
| #72 | 10/11 | cadastro-e-equipe-desktop | Cadastro e entrada da equipe no computador |
| #73 | 11/11 | confirmar-telefone-etapa1 | Confirmar telefone: decisão e etapas |
| #74 | 11/11 | docs/readme-processo-com-ia | README com o processo de desenvolvimento com IA |
| #75 | 11/11 | confirmar-telefone-etapa2 | Confirmar WhatsApp: aviso com animação |
| #76 | 11/11 | confirmar-telefone-etapa3 | Equipe confirma o WhatsApp |
| #77 | 11/11 | motion-confirmar-whatsapp | Animação "Confirmar o WhatsApp" |
| #78 | 11/11 | claude/motion-confirmar-whatsapp | Ajuste da animação no celular |
| #79 | 11/11 | recuperar-senha-etapa1 | Recuperar senha: banco (etapa 1 de 3) |
| #80 | 11/11 | recuperar-senha-etapa2 | Recuperar senha: Edge Function (etapa 2 de 3) |
| #81 | 11/11 | recuperar-senha-etapa3 | Recuperar senha: telas (etapa 3 de 3) |

## Fase 4: acabamento (18 a 26/nov)

| PR | Data | Branch | O que entrou |
|---|---|---|---|
| #83 | 25/11 | claude/vazio-e-pre-carga | Vitrine vazia convida a publicar |

No dia 18/11 e entre 25 e 26/11 também entraram ajustes direto na `main`: detalhe do anúncio com galeria e anúncios semelhantes, selo de WhatsApp confirmado, animação da chave reserva em "Esqueci minha senha" e a área do comércio responsiva.

## Entregas que entraram por merge direto (sem PR)

Algumas etapas foram mescladas na `main` sem abrir pull request. Elas aparecem no histórico como merges:

- Etapa 6: vitrine e detalhe lendo do banco
- Etapa 8: meus anúncios
- Etapa 9: moderação (entrar da equipe, fila e análise), denúncias, usuários e categorias, e fotos com WebP

## Quem escreveu o código

O Git registra autores diferentes porque o projeto foi feito com agentes de código (Cursor e Claude), sob a coordenação da Vanessa. Quem fez o quê, e como o trabalho foi organizado, está no README, na seção **"Como a IA foi usada no desenvolvimento"**.
