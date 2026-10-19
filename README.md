# ISAC Conecta · v2

> A economia do bairro organizada, para quem vive no Cabo de Santo Agostinho.
> A IA transforma as mensagens soltas dos grupos de WhatsApp em anúncios organizados numa vitrine. Moradores publicam de graça, e comércios pagam por destaque. Esse dinheiro ajuda a sustentar o ISAC.

Este repositório é a **versão completa e independente** do projeto, construída etapa por etapa. Ela serve para estudo e como plano B do Projeto Integrador (Residência em Software & IA · GrowUp / Porto Digital), feito para o **Instituto Social e Ambiental do Cabo (ISAC)**.

---

## Comece por aqui

| Se você quer… | Leia |
|---|---|
| Entender o projeto em 5 minutos | [docs/01-visao-e-escopo.md](docs/01-visao-e-escopo.md) |
| Saber o que o sistema precisa fazer | [docs/02-requisitos.md](docs/02-requisitos.md) |
| Ver como as peças se encaixam | [docs/03-arquitetura.md](docs/03-arquitetura.md) |
| Criar o banco no Supabase | [docs/04-banco-de-dados.md](docs/04-banco-de-dados.md) |
| Montar o motor de IA | [docs/05-motor-de-ia.md](docs/05-motor-de-ia.md) |
| Saber qual tela fazer e onde está no Figma | [docs/06-telas-e-design.md](docs/06-telas-e-design.md) |
| Não expor nada que não devia | [docs/07-seguranca-e-lgpd.md](docs/07-seguranca-e-lgpd.md) |
| **Saber o que fazer agora** | **[docs/08-etapas.md](docs/08-etapas.md)** |
| Testar antes da apresentação | [docs/09-testes-e-demo.md](docs/09-testes-e-demo.md) |
| Entender por que decidimos assim | [docs/10-decisoes.md](docs/10-decisoes.md) |

**Está usando uma IA para programar?** Mande ela ler o [AGENTS.md](AGENTS.md) primeiro.

---

## Tecnologias

- **Front-end:** React + Vite (JavaScript), React Router, CSS com variáveis (tokens do Figma)
- **Back-end:** Supabase, que oferece:
  - banco de dados PostgreSQL;
  - login (Auth);
  - armazenamento de fotos (Storage);
  - funções no servidor (Edge Functions).
- **IA:** API de um modelo de linguagem, chamada **só** de dentro de uma Edge Function (a chave nunca vai para o navegador).
- **Hospedagem do front:** Vercel
- **Design:** Figma, no arquivo [ISAC CONECTA - MOBILE](https://www.figma.com/design/znliKOBTD6lG8lu9o9GTQq)

## Status

| Parte | Situação |
|---|---|
| Design (Visitante, Morador, Moderador) | ✅ Pronto no Figma: 36 telas |
| Design (Comércio) | 🟡 6 telas em desenho |
| Documentação | ✅ Este repositório |
| Código | ⬜ Começa na [Etapa 0](docs/08-etapas.md) |

## Estrutura de pastas (quando o código existir)

```
isac-conecta-v2/
├── AGENTS.md              ← regras para quem programa (pessoa ou IA)
├── docs/                  ← toda a documentação
├── supabase/
│   ├── migrations/        ← SQL das tabelas e regras de segurança
│   ├── seed.sql           ← dados de exemplo para a demo
│   └── functions/         ← funções no servidor (IA, denúncia)
├── src/
│   ├── components/        ← peças reutilizáveis (mesmos nomes do Figma)
│   ├── pages/             ← telas, separadas por perfil
│   ├── services/          ← tudo que conversa com o Supabase
│   ├── hooks/             ← lógica reaproveitável (ex.: useSessao)
│   ├── styles/            ← tokens.css e estilos globais
│   └── App.jsx            ← rotas
├── .env.example           ← modelo das variáveis (sem valores reais)
└── .gitignore
```
