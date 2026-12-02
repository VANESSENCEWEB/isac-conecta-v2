<div align="center">

# ISAC Conecta

**A IA que transforma o caos do grupo de WhatsApp na economia organizada do bairro**

Classificados com IA · Vitrine com busca · Moderação do ISAC · Renda recorrente para o Instituto

<br />

<img src="./docs/imagens/capa.gif" alt="Animação da capa: uma mensagem do grupo do bairro, 'vendo fogão 4 bocas 250', no centro, ligada às seis categorias do app: Produtos, Serviços, Imóveis, Vagas, Eventos e Comunitário" width="800" />

<br />

![React](https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)
![Deno](https://img.shields.io/badge/Edge_Functions-Deno-000000?style=flat&logo=deno&logoColor=white)
![Groq](https://img.shields.io/badge/IA-Groq_·_gpt--oss--120b-F55036?style=flat)
![Figma](https://img.shields.io/badge/Figma-F24E1E?style=flat&logo=figma&logoColor=white)

<br />

**[📖 Sobre](#-sobre-o-projeto)** ·
**[📸 Telas](#-telas)** ·
**[🧭 Como funciona](#-como-funciona)** ·
**[🏗️ Arquitetura](#️-arquitetura)** ·
**[🎨 Front-end](#-front-end)** ·
**[🗄️ Back-end](#️-back-end-supabase)** ·
**[🤖 API e IA](#-api-e-ia-edge-function)** ·
**[🔒 Segurança](#-segurança-e-lgpd)** ·
**[🚀 Rodar](#-rodando-localmente)**

</div>

---

## 📖 Sobre o projeto

O **ISAC Conecta** é o Projeto Integrador da Residência em Software e IA (**GrowUp / Porto Digital**), feito para um desafio real: o do **Instituto Social e Ambiental do Cabo (ISAC)**, uma associação sem fins lucrativos do Cabo de Santo Agostinho (PE) que hoje vive de doações e rifas.

**O problema.** A economia do bairro acontece nos grupos de WhatsApp. Num grupo real de vendas do litoral que analisamos (1.009 pessoas), as **mensagens somem em 7 dias**: quem anuncia precisa repetir o anúncio toda semana, e quem procura não tem como buscar nada. Fica tudo misturado: anúncio, "bom dia", aviso e golpe.

**A solução.** O morador cola a mensagem dele (ou importa a conversa exportada do grupo). A IA transforma o texto informal num anúncio organizado, com título, categoria e preço, e marca o que parece golpe ou item proibido. A pessoa revisa, e a equipe do ISAC modera. Aprovado, o anúncio vai para uma **vitrine com busca**.

**O modelo de negócio.** É grátis para quem procura e para quem publica. O **comércio paga pelo alcance**: destaque na vitrine, com selo de verificado para dar confiança (pagamento ainda simulado). Como próximo passo está o "Melhorar com IA". Parte de cada real vai para o ISAC, rumo à meta de **R$ 2.000 por mês** de renda recorrente.

## 📸 Telas

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/telas/visitante/03-vitrine-mockup.jpg" alt="Vitrine no computador e no celular: busca, chips das seis categorias e anúncios em destaque com fotos" loading="lazy" />
      <br />
      <sub><b>🏠 Vitrine</b> · busca, categorias e destaques</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/telas/visitante/04-detalhe-mockup.jpg" alt="Detalhe do anúncio no computador e no celular, com foto, preço, origem no grupo do bairro e aviso de negociação segura" loading="lazy" />
      <br />
      <sub><b>📄 Detalhe</b> · origem, aviso de segurança e denúncia</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/telas/morador/02-publicar-mockup.jpg" alt="Tela Publicar anúncio no computador e no celular, com campo para colar a mensagem e botão Importar conversa" loading="lazy" />
      <br />
      <sub><b>✍️ Publicar</b> · colar a mensagem ou importar o .txt</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/telas/visitante/09-termos-mockup.jpg" alt="Página de Termos de uso do ISAC Conecta no computador e no celular" loading="lazy" />
      <br />
      <sub><b>⚖️ Termos e Privacidade</b> · pedido do ISAC, com base na LGPD</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/imagens/processando-desktop.jpg" alt="Robô da IA lendo a conversa, com os contadores de mensagens lidas, anúncios e para revisar subindo" loading="lazy" />
      <br />
      <sub><b>🤖 A IA trabalhando</b> · o robô lê e monta os cards</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/imagens/pronto-desktop.jpg" alt="Tela Pronto com sete anúncios organizados, um marcado como possível golpe, e o botão Revisar e publicar" loading="lazy" />
      <br />
      <sub><b>✅ Pronto</b> · cards montados, golpe marcado e conversas ignoradas</sub>
    </td>
  </tr>
</table>

<p align="center">
  <a href="./docs/TELAS.md"><b>📱🖥️ Ver todas as telas (celular e computador), por perfil →</b></a>
</p>

O design completo (Visitante, Morador, Comércio e Moderador) está no Figma: [ISAC CONECTA - MOBILE](https://www.figma.com/design/znliKOBTD6lG8lu9o9GTQq).

## 🧭 Como funciona

```mermaid
flowchart LR
    A["📱 Morador<br/>cola a mensagem ou<br/>importa o .txt do grupo"] --> B["🛡️ O app protege<br/>tira nomes, avisos<br/>e conversa comum"]
    B --> C["🤖 A IA monta os cards<br/>título, categoria, preço<br/>+ alerta de golpe"]
    C --> D["✍️ A pessoa revisa<br/>edita, descarta e<br/>assume a responsabilidade"]
    D --> E["👩‍⚖️ O ISAC modera<br/>aprova, pede ajuste<br/>ou recusa com motivo"]
    E --> F["🏪 Vitrine<br/>com busca e filtros"]
```

**Anúncios das outras pessoas do grupo** não são publicados por quem importou. Eles viram **convites**: o ISAC manda um link pelo WhatsApp oficial, um por pessoa, com "responda SAIR". Só vai ao ar se o dono confirmar com o telefone dele. Sem resposta em 7 dias, os dados são apagados.

## 🏗️ Arquitetura

```mermaid
flowchart LR
    subgraph FRONT["🎨 Front-end · React + Vite"]
        P["pages/<br/>telas"] --> S["services/<br/>ia.js · anuncios.js · auth.js"]
    end
    subgraph SUPA["🗄️ Back-end · Supabase"]
        AUTH["Auth<br/>telefone + senha"]
        DB[("PostgreSQL<br/>tabelas + RLS<br/>+ gatilhos")]
        EF["⚡ Edge Function<br/>classificar-anuncio"]
    end
    IA["🧠 Groq<br/>gpt-oss-120b"]
    S -- "chave pública (anon)" --> AUTH
    S -- "chave pública (anon)" --> DB
    S -- "token do login" --> EF
    EF -- "chave secreta (secret)" --> IA
    EF -. "sem IA? motor de regras" .-> EF
```

<table>
<tr>
<td width="33%" valign="top">

**🎨 Front-end**
- React 19 + Vite
- React Router 7
- JavaScript, sem TypeScript
- CSS com tokens do Figma
- Animações com CSS e a Web Animations API
- oxlint

</td>
<td width="33%" valign="top">

**🗄️ Back-end**
- Supabase Auth (telefone + senha)
- PostgreSQL com RLS em todas as tabelas
- Gatilhos e funções em PL/pgSQL
- Schema `privado`, fora da API
- pg_cron (limpeza diária)

</td>
<td width="33%" valign="top">

**🤖 API e IA**
- Edge Function em Deno (TypeScript)
- Groq, no formato da API OpenAI
- Motor de regras local (plano B)
- Prompt versionado
- Testes no Node, sem internet

</td>
</tr>
</table>

O app **não tem servidor próprio**: o Supabase oferece banco, login e funções. Quem decide o que cada pessoa pode ver ou mudar é o **banco** (RLS), não a tela. Mesmo que alguém mexa no front-end, o banco não deixa.

---

## 🎨 Front-end

React + Vite, pensado primeiro para o celular e adaptado ao computador (a partir de 900 px).

| Rota | Tela | Quem acessa |
|---|---|---|
| `/` | **Página inicial** para quem chega sem conta | Visitante |
| `/vitrine` · `/buscar` | **Vitrine**: busca, chips das 6 categorias, destaques e "Ver mais" | Todos |
| `/anuncio/:id` | **Detalhe**: fotos, preço, origem, "Chamar no WhatsApp" e denúncia | Todos |
| `/entrar` · `/cadastro` | Login e cadastro com telefone e senha, com validação ao vivo | Visitante |
| `/publicar` | **Publicar com IA**: Entrada → Processando → Revisão → Confirmação | Morador e comércio |
| `/termos` · `/privacidade` | Termos de uso e Política de privacidade | Todos |
| `/confirmar-telefone` | **Confirmar o WhatsApp** antes de publicar | Logado |
| `/recuperar-senha` | Recuperar a senha com o código | Visitante |
| `/convite/:codigo` | Convite para o dono confirmar o anúncio | Com o link |
| `/meus-anuncios` · `/perfil` | Os anúncios da pessoa e a conta | Logado |
| `/negocio/*` | Área do comércio: destaque e selo | Comércio |
| `/equipe/*` | Moderação: fila, denúncias, selos, painel, usuários e categorias | Moderador |

**Destaques**
- **Robô da IA animado** (`src/components/motion/`): a conversa vira cards na frente da pessoa, com contadores e etapas (Ler → Separar → Extrair → Checar). Respeita o `prefers-reduced-motion` e anuncia o progresso para leitores de tela (`aria-live`).
- **Conversas ignoradas:** o que a IA achou que não era anúncio aparece numa lista, e a pessoa pode marcar **"É anúncio"**. A IA erra, e a pessoa corrige.
- **Importar o .txt do WhatsApp:** lê os formatos do iPhone e do Android, ignorando avisos automáticos e anexos. A leitura dos autores é feita no próprio aparelho (`src/utils/conversaWhatsApp.js`).
- **Telefone mascarado** nas telas (`9 9701-••••`) e **nenhum dado pessoal no console**.
- **Acessibilidade:** alvos de toque de 44 px, `aria-label` nos botões só com ícone, foco visível e contraste AA.
- **Design system em tokens** (`src/styles/tokens.css`): nenhum componente usa cor em hexadecimal.

## 🗄️ Back-end (Supabase)

Tudo em SQL versionado, em `supabase/migrations/`, para rodar na ordem:

| Migration | O que faz |
|---|---|
| `001_tabelas.sql` | As tabelas: perfis, anúncios, fotos, favoritos, denúncias, histórico da moderação, selos e destaques |
| `002_funcoes_e_gatilhos.sql` | Regras automáticas: cria o perfil no cadastro, todo anúncio nasce "pendente", 3 denúncias tiram do ar |
| `003_rls.sql` | Quem lê e quem muda cada tabela (visitante, morador, moderador) |
| `004_funcoes_fora_da_api.sql` | Move as funções de apoio para o schema `privado` (zera os avisos do Security Advisor) |
| `005_convites.sql` | **Convites:** o ISAC importa o grupo e o dono confirma pelo link. Um convite por pessoa, lista do SAIR e limpeza em 7 dias |
| `006_whatsapp_da_conta.sql` | O WhatsApp do anúncio do morador é sempre o telefone da conta |
| `007_limite_da_ia.sql` | Limite diário de análises com IA por morador |
| `008_moderar_anuncio.sql` | Aprovar, pedir ajuste ou recusar, com histórico |
| `009_fotos.sql` | Fotos dos anúncios no Storage |
| `010_denuncias.sql` | Denúncias, com proteção contra abuso |
| `011_usuarios_e_categorias.sql` | Suspender e reativar contas; ligar e ordenar categorias |
| `012_comercio.sql` | Destaque com preço fixo no banco e selo |
| `013_foto_de_perfil.sql` | Foto de perfil |
| `014_painel_de_impacto.sql` | Painel de impacto, só com números somados |
| `015_acompanhar_convite.sql` | O link do convite vira acompanhamento do anúncio |
| `016_painel_series.sql` | Séries por dia e por mês para os gráficos |
| `017_confirmar_telefone.sql` | Confirmar o telefone pelo WhatsApp |
| `018_codigo_de_recuperacao.sql` | Código de recuperação da senha |
| `019_busca_sem_acento.sql` | Busca que ignora acentos |
| `020_senha_provisoria.sql` | Senha provisória gerada pela equipe |
| `021_whatsapp_confirmado_publico.sql` | Selo público "WhatsApp confirmado" (só sim ou não) |

**Regras que o banco garante, mesmo que o front erre:**
- Todo anúncio nasce **pendente** e só a moderação aprova.
- Dados privados ficam em **tabelas separadas** (`perfis_privados`, `anuncio_texto_original`, `anuncio_alerta_ia`), porque o RLS protege linhas, não colunas.
- O alerta de golpe da IA é gravado pelo servidor, e o anunciante não consegue apagá-lo.
- A lista de "não contatar" guarda só o **hash** do telefone.

O passo a passo para rodar está em [supabase/GUIA-BANCO.md](supabase/GUIA-BANCO.md).

## 🤖 API e IA (Edge Function)

A função `classificar-anuncio` (`supabase/functions/classificar-anuncio/`) é a única parte que fala com a IA. **A chave da IA fica só no servidor**, como *secret* do Supabase.

```
texto → separar mensagens → proteger dados → pré-filtro → IA (em lotes de 20)
      → validar → (se a IA falhar: motor de regras) → marcar repetidos → resposta
```

**Como o front chama** (`src/services/ia.js`):

```js
const { data } = await supabase.functions.invoke('classificar-anuncio', {
  body: { texto },                        // a mensagem ou a conversa inteira
  // body: { texto, forcar_anuncio: true } // "É anúncio": uma conversa ignorada
  // body: { texto, modo: 'convites' }     // só moderador: volta com quem postou
})
```

**O que volta:**

```json
{
  "versao_prompt": "1.2",
  "fonte": "ia",
  "resumo": { "mensagens_lidas": 25, "anuncios": 17, "para_revisar": 2, "ignoradas": 8 },
  "itens": [
    { "titulo": "Fogão 4 bocas seminovo", "categoria": "produtos", "preco": 250,
      "tipo_preco": "valor", "bairro": "Vila Social", "alerta": null, "confianca": 0.92 }
  ],
  "ignoradas": [ { "texto": "Bom dia vizinhança", "motivo": "conversa" } ]
}
```

**Destaques**
- **Seis categorias:** produtos, serviços, imóveis, vagas, eventos e comunitário.
- **Alertas:** golpe (pix adiantado, preço muito abaixo, pedido de código) e itens proibidos (drogas, armas, animais silvestres e **pirataria**, como IPTV e TV box desbloqueada).
- **Plano B:** se a IA cair ou o limite acabar, um **motor de regras** escrito pela equipe monta os cards. O app nunca para.
- **Os nomes não vão para a IA:** o separador tira o autor de cada mensagem antes do envio, e há teste para isso.
- **Prompt versionado** (`prompt.ts`): cada anúncio guarda qual versão do prompt o gerou.

O passo a passo está em [supabase/GUIA-IA.md](supabase/GUIA-IA.md), e os exemplos de teste em [docs/exemplos-ia.md](docs/exemplos-ia.md).

---

## 🔒 Segurança e LGPD

- 🔑 **Chaves:** no navegador vai só a chave pública (`anon`). A chave da IA e a `service_role` ficam como *secrets*.
- 🧱 **RLS em todas as tabelas:** começa tudo fechado e só abre o necessário.
- 🙈 **Dados mínimos:** os nomes de quem escreveu no grupo não vão para a IA, e as conversas reais **não entram no repositório**.
- 📱 **Só o dono publica:** o anúncio usa o número da conta. Os anúncios dos outros viram convite, com consentimento e "responda SAIR".
- ⚖️ **Responsabilidade:** a pessoa aceita que o anúncio é dela, no cadastro e em cada publicação, como o ISAC pediu.
- 🧪 **Testado:** mais de 200 verificações em SQL no banco, várias tentando burlar as regras como visitante, morador e moderador.

O checklist completo está em [docs/07-seguranca-e-lgpd.md](docs/07-seguranca-e-lgpd.md).

## 💡 Decisões técnicas

Cada decisão está registrada, com o porquê, em [docs/10-decisoes.md](docs/10-decisoes.md). As principais:

<details>
<summary><b>1. Não ler o grupo do WhatsApp automaticamente</b></summary>

A API oficial custa dinheiro, exige empresa aprovada e só permite mandar mensagem para quem autorizou antes. As bibliotecas não oficiais violam os termos e fazem o número ser banido. Por isso o app usa a mensagem colada ou o `.txt` exportado: é a própria pessoa que decide o que entra.

</details>

<details>
<summary><b>2. Dados privados em tabelas separadas</b></summary>

O RLS do PostgreSQL protege **linhas**, não colunas. Se o texto original (com telefones de terceiros) ficasse na tabela de anúncios, qualquer visitante o leria junto com o anúncio ativo. Por isso ele fica em `anuncio_texto_original`, que só o dono e a moderação leem.

</details>

<details>
<summary><b>3. Groq no plano grátis, com motor de regras de plano B</b></summary>

É gratuita, não exige cartão e não usa os dados para treinar. Ela usa o formato da API OpenAI, então trocar de serviço é só mudar os *secrets*. O motor de regras garante que o app funcione mesmo sem IA.

</details>

<details>
<summary><b>4. Convites para os anúncios das outras pessoas</b></summary>

Publicar o anúncio de alguém com o telefone dela, sem permissão, é um risco de LGPD. Com o convite, o dono decide e assume a responsabilidade pelo termo. E cada convite traz um vendedor real para o app.

</details>

<details>
<summary><b>5. IA grátis para o morador, com limite justo</b></summary>

Cobrar do morador esvaziaria a vitrine, que é o que dá valor ao destaque pago. O limite diário protege a cota grátis da IA, e passar dele não trava ninguém: o motor de regras assume.

</details>

## 🧪 Testes

| Parte | Testes | Como rodar |
|---|---|---|
| Motor de IA (Edge Function) | 50 | `node --test --experimental-strip-types "supabase/functions/classificar-anuncio/testes/*.test.ts"` |
| Front-end (utils e motion) | 185 | `node --test "src/**/*.test.js"` |
| Recuperar senha e senha provisória | 21 | `node --test --experimental-strip-types "supabase/functions/*senha*/testes/*.test.ts"` |
| Banco (segurança e regras) | mais de 200 | No SQL Editor do Supabase: os arquivos de `supabase/testes/` |

Os testes da IA rodam **sem internet**: uma "IA falsa" responde, e os exemplos usam nomes e telefones fictícios. Para medir a IA de verdade há o `testes/avaliar-ia.ts` (meta: 85% de acerto na categoria).

## 🚀 Rodando localmente

**Requisitos:** Node 22, uma conta no [Supabase](https://supabase.com) e uma chave da [Groq](https://console.groq.com) (opcional: sem ela, o motor de regras assume).

```bash
# 1. Clone e instale
git clone https://github.com/VANESSENCEWEB/isac-conecta-pi.git
cd isac-conecta-pi
npm install

# 2. Configure o front (só a URL e a chave pública do Supabase)
cp .env.example .env
#    VITE_SUPABASE_URL=...      (Supabase → Project Settings → API)
#    VITE_SUPABASE_ANON_KEY=... (a chave anon ou publishable; nunca a service_role)

# 3. Rode
npm run dev        # http://localhost:5173
```

**O banco:** no SQL Editor do Supabase, rode as migrations de `supabase/migrations/` na ordem, depois o `seed.sql` e os testes. Detalhes em [supabase/GUIA-BANCO.md](supabase/GUIA-BANCO.md).

**A IA:** em Supabase → Edge Functions → Secrets, crie `LLM_API_KEY`. Depois, publique a função:

```bash
npx supabase functions deploy classificar-anuncio
```

**Para a demonstração:** importe [`docs/demo/conversa-exemplo.txt`](docs/demo/conversa-exemplo.txt), uma conversa fictícia no formato real do WhatsApp.

## 📂 Estrutura

```
isac-conecta/
├── docs/                          # Documentação: visão, requisitos, arquitetura, decisões
│   ├── demo/                      # Conversa de exemplo para a apresentação
│   └── imagens/                   # Telas deste README
├── public/                        # Logo, ícones das categorias e fotos da demo
├── src/
│   ├── components/                # Botão, cards, cabeçalho, navegação…
│   │   └── motion/                # Robô da IA, contadores, etapas e conversas ignoradas
│   ├── contexto/ · hooks/         # Sessão (login e papel) e favoritos
│   ├── pages/                     # As telas (Vitrine, Detalhe, Publicar, Cadastro…)
│   │   └── publicar/              # Entrada, Revisão, Confirmação e Enviado
│   ├── services/                  # Quem fala com o Supabase: auth, anúncios e IA
│   ├── styles/                    # Tokens do design system
│   └── utils/                     # Preço, data, leitura do .txt, validações
└── supabase/
    ├── migrations/                # 001 a 021: tabelas, regras, RLS e funções
    ├── functions/
    │   ├── classificar-anuncio/   # A API da IA (Deno + TypeScript)
    │   ├── recuperar-senha/       # Troca a senha com o código
    │   └── senha-provisoria/      # Senha temporária gerada pela equipe
    ├── testes/                    # Testes de segurança do banco
    ├── seed.sql                   # Dados da demo
    ├── GUIA-BANCO.md
    └── GUIA-IA.md
```

## 🗺️ Roadmap

- [x] Design no Figma (Visitante, Morador, Comércio e Moderador), celular e computador
- [x] Banco com RLS, gatilhos e testes de segurança em SQL
- [x] Cadastro e login com telefone e senha
- [x] Motor de IA com plano B, alertas de golpe e pirataria
- [x] Publicar com IA: colar ou importar a conversa, "Qual desses é você?", revisão e envio para a moderação
- [x] Vitrine com os anúncios reais do banco, busca e filtros
- [x] Moderação, denúncias e convites com dupla aprovação (ISAC + dono)
- [x] Área do comércio: destaque, selo de verificado e Termo de Destaque
- [x] Painel de impacto, com a barra rumo aos R$ 2.000 por mês
- [x] Termos de uso, Política de privacidade e Termo de Destaque (versão 1.1)
- [x] Confirmar o telefone pelo WhatsApp antes de publicar
- [x] Recuperar a senha (código de recuperação e senha provisória)
- [x] Meus anúncios: editar, encerrar e excluir, com o motivo quando a moderação pede ajuste
- [x] Perfil: salvos, vistos, meus dados e trocar senha
- [x] Fotos nos anúncios (WebP) e foto de perfil
- [x] Equipe: gestão de usuários (suspender e reativar) e de categorias
- [x] Busca que ignora acentos e selo público "WhatsApp confirmado"
- [x] Versão para computador, com motion e acessibilidade (alvos de 44 px, foco visível, contraste AA)
- [ ] Pix real (hoje é simulado)
- [ ] Integração com a WhatsApp Business Platform
- [ ] **Melhorar com IA** para o comércio
- [ ] **Página do comércio** com link próprio (ver abaixo)
- [ ] Páginas do menu (Instituto ISAC, Dicas de segurança, Notícias) e acessibilidade (VLibras e botão A+)
- [ ] Excluir a própria conta e criar categoria pela tela
- [ ] Contatos oficiais do ISAC (WhatsApp, Instagram e e-mail)
- [ ] Entrega: checklist de segurança e LGPD, publicar na Vercel e ensaiar a demo

### Próximas fases: página do comércio (a implementar)

Cada comércio terá uma página própria no ISAC Conecta, com link para compartilhar no grupo de WhatsApp. A proposta não é substituir o grupo, e sim complementá-lo: o grupo continua sendo o lugar da conversa, e a página guarda o que o comércio oferece, sem se perder entre as mensagens.

- **Fase 1:** página com os anúncios aprovados do comércio e botão "Copiar link pro grupo".
- **Fase 2:** catálogo digital, em que a IA separa itens e preços a partir da mensagem colada, com revisão do comerciante e moderação.
- **Fase 3:** novos modelos de página conforme o tipo de negócio.

**Como vamos implementar (Fase 1)**

1. **Banco:** nova migration com o endereço curto do comércio (`slug`), único, só com letras minúsculas, números e hífen.
2. **Quem pode ter:** conta de comércio com o selo Verificado.
3. **Tela:** rota pública `/p/:slug`, com o nome do comércio, o selo e os anúncios aprovados.
4. **Compartilhar:** botão "Copiar link pro grupo" na área do comércio.
5. **Segurança:** RLS libera só o que já é público (anúncios ativos e o nome do comércio). Telefone da conta, endereço do pedido de selo e anúncios em análise não aparecem. O banco valida o `slug` e reserva nomes usados pelo site.

Hoje a área do comércio mostra essa página como **"Em breve"**. O preço e o plano em que ela entra ainda serão definidos.

O passo a passo de cada etapa está em [docs/08-etapas.md](docs/08-etapas.md) e as decisões em [docs/10-decisoes.md](docs/10-decisoes.md).

## 🤖 Como a IA foi usada no desenvolvimento

Este é um projeto da Residência em **Software e IA**, então a IA não está só no produto: ela também foi uma ferramenta de trabalho, do jeito que um time de desenvolvimento usa hoje.

**Quem fez o quê**

| | Papel |
|---|---|
| **Vanessa Rafaella** | Coordenação, produto e regras de negócio, design no Figma, todas as decisões (registradas em `docs/10-decisoes.md`), revisão de cada entrega, testes no navegador e no banco, e a publicação |
| **Cursor** (agente de código) | Primeiras versões das telas e da navegação, a partir do Figma e das especificações |
| **Claude** (Anthropic) | Banco de dados e segurança (RLS, migrations e testes em SQL), motor de IA, motion, versões para computador, revisão de acessibilidade e documentação |

**Como o trabalho foi organizado**

- **Uma etapa por vez**, cada uma com um objetivo claro e "como testar" escrito em [docs/08-etapas.md](docs/08-etapas.md).
- **Regras para a IA por escrito:** o [AGENTS.md](AGENTS.md) diz como o código deve ser (comentado em português, funções pequenas, segurança e LGPD) e o que nunca pode acontecer (chaves no código, dados pessoais no console, anúncio sem moderação).
- **Laboratório e versão publicada:** o desenvolvimento passo a passo, com uma branch e um pull request por entrega (mais de 70), fica no repositório privado `isac-conecta-v2`. Depois de testada e aprovada pela Vanessa, cada entrega é copiada para este repositório, que é o que vai ao ar.
- **Nada entra sem conferência:** testes automáticos (JavaScript e SQL), prints de cada tela no celular e no computador ([docs/TELAS.md](docs/TELAS.md)) e revisão no navegador antes de publicar.

## 👥 Time 05

| Pessoa | Frente | O que fez |
|---|---|---|
| **Vanessa Rafaella** | Coordenação, documentação e design de telas (Figma) | App integrado (`isac-conecta-v2`): mais de 300 commits e 66 pull requests |
| **Matheus Enrique** | Design de telas (Figma) | 6 telas do perfil de Comércio: planos, destaque com Pix ilustrativo, pagamentos e selo de verificação |
| **James Silva** | Back-end e banco de dados | API: Supabase, papéis e RLS, moderação, JWT, migrations, comunidade. Login e cadastro no front |
| **Kaio Gabriel** | Back-end e banco de dados | API: proteção de rotas (AuthGuard e RolesGuard). Front: tela de vitrine e página do comércio |
| **Demetrius Moura** | Motor de IA | Protótipo de extração de anúncios (prompt, validação, leitor de WhatsApp). Ainda não integrado |
| **João Vitor** | Motor de IA | Extração de dados de imagem usando IA (front BKO) |
| **Thawana** | Front-end | Front BKO (Next.js): autenticação, denúncias, filtros, endpoints de administração, 16 commits |
| **Suedson** | Front-end | Telas de perfil, publicação, meus anúncios, comércio e moderação (front BKO) |
| **Luan** | Front-end | A confirmar |

📋 O que cada pessoa fez e onde está o trabalho (front, API e Figma): [docs/CONTRIBUICOES.md](docs/CONTRIBUICOES.md). Linha do tempo do app: [docs/HISTORICO.md](docs/HISTORICO.md).

## 👩‍💻 Sobre a autora desta versão

<table>
<tr>
<td width="150" align="center">
<a href="https://github.com/VANESSENCEWEB">
<img src="https://github.com/VANESSENCEWEB.png" width="120" style="border-radius: 50%" alt="Foto de perfil de Vanessa Lima no GitHub" />
</a>
</td>
<td>

**Vanessa Rafaella Carneiro de Lima**

Estudante de Sistemas para Internet na UNICAP (Pernambuco, Brasil).
Fundadora da VanessenceWeb Ltd (UK). Apaixonada por front-end, UX e qualidade de código.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://linkedin.com/in/vanessa-lima-web)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat&logo=github&logoColor=white)](https://github.com/VANESSENCEWEB)

</td>
</tr>
</table>

## 🙏 Créditos e agradecimentos

- **Instituto Social e Ambiental do Cabo (ISAC)**: pelo desafio real e pela confiança
- **GrowUp / Porto Digital**: pela Residência em Software e IA
- **Supabase** e **Groq**: pelos planos gratuitos que tornam o projeto possível

---

<div align="center">

**Se este projeto te inspirou, deixe uma ⭐ no repositório!**

Feito com 💚 no Cabo de Santo Agostinho e em Recife · Pernambuco · Brasil

</div>
