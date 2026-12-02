# Contribuições do grupo

Este documento mostra **quem fez o quê** no ISAC Conecta e **onde cada trabalho está guardado**. O código do grupo continua nos repositórios onde foi feito. **Nada dele foi copiado ou misturado** neste repositório (o `isac-conecta-v2`), que é a versão integrada do app.

Os dados vêm do Git e foram conferidos em 02/12/2026. Onde a pessoa mandou o próprio relato, isso está indicado.

## Onde está cada coisa

| O quê | Repositório ou arquivo | Observação |
|---|---|---|
| App integrado (Vite + React + Supabase) | `VANESSENCEWEB/isac-conecta-v2` | Linha do tempo em [HISTORICO.md](HISTORICO.md) |
| Front BKO (Next.js) | Original: `Thawanaaa/bko-isac-conecta`<br>Cópia: `VANESSENCEWEB/bko-isac-conecta` | Cópia com todas as branches. Tag `entrega-grupo` na `main` (commit `0054834`) |
| API (Supabase, autenticação, moderação) | Original: `jamessilva-unicap/api-isac-conecta`<br>Cópia: `VANESSENCEWEB/api-isac-conecta` | Cópia com todas as branches. Tag `entrega-grupo` na `main` (commit `3a5419e`) |
| Design (Figma) | Original: [ISAC CONECTA - MOBILE](https://www.figma.com/design/znliKOBTD6lG8lu9o9GTQq)<br>Cópia do Matheus: [telas do Comércio](https://www.figma.com/design/AzqLq76wfn2AVFjZ5wVebL/ISAC-CONECTA---MOBILE--Copy-?node-id=3-7&p=f&t=tsruf8POuAQJiKP2-0) | O app segue o design do Figma |

## Contribuições por pessoa

| Pessoa | Frente | O que fez | Onde está | Prova |
|---|---|---|---|---|
| **Vanessa Rafaella** | Coordenação, documentação e design | App integrado: produto, decisões, design, revisão e testes | `isac-conecta-v2` | Mais de 300 commits e 66 pull requests ([HISTORICO.md](HISTORICO.md)). O uso de agentes de código está no README |
| **Thawana** | Front-end | Estrutura do front BKO, autenticação e usuário logado, filtros, tela de denúncias, interfaces do banco, endpoints de administração, validação de cadastro e e-mail | `bko-isac-conecta` (`main`, `dev`) | 16 commits, de 13/10 a 15/11 |
| **James Silva** | Back-end e banco | API: Supabase, papéis e RLS, moderação, JWT com renovação, migrations, módulo de comunidade, endpoints de administração e validação de e-mail. No front: login e cadastro e integração com o banco | `api-isac-conecta` (`main`) e, no front, `@james.silva/login-cadastro` e `@james.silva/integração-bko-banco-de-dados` | 17 commits na API (13/10 a 15/11) e 2 no front. Os commits estão em mais de um e-mail do mesmo autor |
| **Kaio Gabriel** | Back-end e banco | API: proteção de rotas (AuthGuard e RolesGuard). Front: nova tela de vitrine e página do comércio | `api-isac-conecta` (`kaio/protecao-rotas`) e `bko-isac-conecta` (`main`) | 1 commit na API (19/10, `bae111c`) e 3 no front (01/12). Relato do próprio Kaio e prints da branch e do front. O front tem endereço publicado (Vercel) |
| **Suedson** | Front-end | Telas de perfil, publicação, meus anúncios, comércio e moderação | `bko-isac-conecta`, branch `@suedson.jr/publicar-anuncio-e-moderacao` | Commit `53264a6` e merge do PR #1, ambos de 21/10. Relato do próprio Suedson e prints do commit e da branch |
| **João Vitor** | Motor de IA | Função de extrair dados de uma imagem (nome do produto, categoria e preço) e transformar em anúncio, usando IA | `bko-isac-conecta`, branch `extracao-imagem-por-ia` | Commit `6432fe0` e merge do PR #2, ambos de 02/11. Relato do próprio João Vitor. O README do front descreve a função |
| **Matheus Enrique** | Design (Figma) | Seis telas da área do Comércio: planos Grátis e Destaque, contratação do destaque com pagamento Pix ilustrativo, status e histórico de pagamentos, solicitação e acompanhamento do selo de verificação, seguindo o Design System | Figma, cópia do Matheus (link acima) | Histórico de versões com atividade dele em 19/10 e a versão "Versão finalizada". Relato do próprio Matheus |
| **Demetrius Moura** | Motor de IA | Módulo IA 1 · Extração: identificação de anúncios, extração de informações, interface de teste e documentação (prompt versionado, validação da resposta e leitor de exportação do WhatsApp). Não está integrado ao v2, que tem motor de IA próprio (função `classificar-anuncio`) | Pasta `ia-extracao`, no Pull Request #3 do `bko-isac-conecta` (ainda aberto, sem merge) | [Pull Request #3](https://github.com/Thawanaaa/bko-isac-conecta/pull/3): 5 commits de Demetrius581 e 5 arquivos (`extracao.js`, `index.html`, `prompt_v1.txt`, `README.md`, `testes.md`), todos de 02/12/2026. Relato do próprio Demetrius |
| **Luan** | Front-end | A confirmar | A confirmar | Nenhum commit identificado nos repositórios do grupo até 02/12/2026 |

## Resumo em 3 linhas: Thawana e James

Estas duas pessoas ainda não enviaram o próprio relato. As 3 linhas abaixo foram escritas por **Vanessa Lima a partir dos commits** dos repositórios, e valem até a confirmação deles.

**Thawana (front-end)**
- **O que fez:** estrutura do front BKO (Next.js), tela de denúncias, filtros, componente que exige autenticação, contexto do usuário logado, interfaces do banco, endpoints de administração de usuários e perfis, confirmação de senha e validação de e-mail.
- **Onde está:** repositório `Thawanaaa/bko-isac-conecta`, nas branches `main`, `dev`, `thawana.dantas/filtros` e `thawana.dantas/telas-denuncia`.
- **Como provar:** 16 commits dela, de 13/10 a 15/11/2026. No repositório: `git log --author="Thawana"`.

**James Silva (back-end e banco)**
- **O que fez:** API com Supabase, papéis e RLS, moderação, JWT com renovação, tratamento de erro, migrations, módulo de comunidade, anúncios aprovados, endpoints de administração e validação de e-mail. No front, login e cadastro e a integração com o banco.
- **Onde está:** repositório `jamessilva-unicap/api-isac-conecta` (`main` e `@james.silva/autenticacao-permissoes`). No front: `@james.silva/login-cadastro` e `@james.silva/integração-bko-banco-de-dados`.
- **Como provar:** 17 commits na API (13/10 a 15/11/2026) e 2 no front. Os commits dele aparecem com mais de um e-mail: `git shortlog -sne --all`.

## Como conferir

No repositório de cada um, na pasta do projeto:

```
git shortlog -sne --all
git log --all --format="%h | %an | %ad | %s" --date=short
```

Os commits do mesmo autor podem aparecer com e-mails diferentes.

## O que está integrado e o que não está

- O `isac-conecta-v2` é a versão integrada e entregue do app.
- O front BKO e a API são o trabalho do grupo em repositórios separados. Eles usam outra stack e **não foram integrados ao v2** a tempo da entrega.
- Os protótipos e telas que não entraram no v2 estão aqui para mostrar a autoria, sem alterar o código de ninguém.
