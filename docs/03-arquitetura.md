# 03 · Arquitetura

## Visão geral

```
 ┌──────────────────────────┐        ┌───────────────────────────────────────┐
 │  Navegador (celular)     │        │  Supabase                             │
 │  React + Vite            │        │                                       │
 │                          │ chave  │  Auth ........ login telefone+senha   │
 │  pages/ → services/ ─────┼─anon──▶│  PostgreSQL .. tabelas + RLS          │
 │                          │        │  Storage ..... fotos dos anúncios     │
 │                          │        │  Edge Functions                       │
 │                          │───────▶│   • classificar-anuncio ──┐           │
 └──────────────────────────┘        │   • denunciar             │           │
                                     └───────────────────────────┼───────────┘
                                                                 │ chave da IA
                                                                 ▼ (secret)
                                                        ┌──────────────────┐
                                                        │  API do modelo   │
                                                        │  de linguagem    │
                                                        └──────────────────┘
```

**Por que assim?**
- **Um repositório só e sem servidor próprio.** O Supabase já oferece banco, login, arquivos e funções, e dá para entender o caminho inteiro sem manter um back-end separado.
- **A IA roda dentro de uma Edge Function.** Assim a chave da IA nunca chega ao navegador.
- **Quem pode ver ou mudar o quê é decidido no banco (RLS).** Mesmo que alguém mexa no front-end, o banco não deixa.

## Camadas do front-end

| Pasta | Responsabilidade | Exemplo |
|---|---|---|
| `src/styles/` | Tokens do Figma em variáveis CSS | `--cor-acao-principal: #0F4D3A;` |
| `src/components/` | Peças visuais reutilizáveis, sem chamar o banco | `<Botao tipo="perigo">`, `<CardAnuncio>` |
| `src/pages/` | Telas: juntam componentes e chamam os `services` | `pages/visitante/Vitrine.jsx` |
| `src/services/` | **Único lugar** que conversa com o Supabase | `buscarAnuncios({ categoria, busca })` |
| `src/hooks/` | Lógica de estado reaproveitável | `useSessao()` devolve o usuário e o papel |
| `src/lib/supabase.js` | Cria o cliente do Supabase com as variáveis do `.env` | |

## Rotas e perfis

| Rota | Tela | Quem acessa |
|---|---|---|
| `/` | Vitrine | Todos |
| `/buscar` | Busca e filtros | Todos |
| `/anuncio/:id` | Detalhe | Todos |
| `/entrar`, `/cadastro` | Login e cadastro | Só quem não está logado |
| `/termos`, `/privacidade` | Textos legais | Todos |
| `/publicar` | Entrada → Processando → Revisão → Confirmação | Morador, Comércio |
| `/meus-anuncios`, `/meus-anuncios/:id`, `/meus-anuncios/:id/editar` | Gestão dos próprios anúncios | Morador, Comércio |
| `/perfil` | Perfil | Logados |
| `/negocio`, `/negocio/destaque`, `/negocio/selo` | Área do comércio | Comércio |
| `/equipe/entrar` | Login da equipe | Todos |
| `/equipe/fila`, `/equipe/anuncio/:id` | Moderação | Moderador |
| `/equipe/denuncias`, `/equipe/selos`, `/equipe/painel` | Moderação | Moderador |
| `/equipe/usuarios`, `/equipe/categorias` | Gestão | Moderador |

**Guarda de rota:** um componente `<RotaProtegida papeis={['moderador']}>` confere o papel com `useSessao()`. Quem não tem o papel é levado para `/entrar` ou para a tela "Entre para publicar".
**Atenção:** a guarda só melhora a experiência. **Quem protege de verdade é o RLS no banco.**

**Barra inferior por perfil** (componente `NavegacaoInferior`, propriedade `perfil`):

| Perfil | Itens |
|---|---|
| Visitante | Vitrine · Buscar · (+) · Entrar |
| Morador | Vitrine · Buscar · (+) · Anúncios · Perfil |
| Comércio | Vitrine · Negócio · (+) · Perfil |
| Moderador | Fila · Denúncias · Selos · Painel · Perfil (sem o +) |

## Variáveis de ambiente

| Variável | Onde | Para quê |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env` do front | Endereço do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | `.env` do front | Chave **pública**: só funciona dentro das regras do RLS |
| `LLM_API_KEY` | *secret* da Edge Function | Chave da IA (**nunca** no front) |
| `LLM_MODEL` | *secret* da Edge Function | Nome do modelo (padrão: `openai/gpt-oss-120b`; o `llama-3.3-70b-versatile` foi desligado em 16/ago/2026) |
| `LLM_BASE_URL` | *secret* da Edge Function | Endereço da IA no formato OpenAI (padrão: Groq) |

## Fluxo principal: publicar com IA

1. O morador cola o texto em `/publicar`.
2. O front chama `services/ia.js → classificarTexto(texto)`, que invoca a Edge Function `classificar-anuncio` com o token da sessão.
3. A função:
   - confere se a pessoa está logada;
   - limita o tamanho do texto;
   - remove os dados de terceiros;
   - chama a IA;
   - **valida o JSON** que volta;
   - devolve uma lista de rascunhos.
4. O front mostra a **Revisão**. A pessoa corrige, marca o que vai enviar e aceita a responsabilidade.
5. `services/anuncios.js → enviarParaModeracao(rascunhos)` faz o `insert` com `status = 'pendente'`. O RLS garante que `autor_id = auth.uid()`.
6. O moderador vê o anúncio na Fila e aprova, o que faz o status virar `ativo`, e ele aparece na Vitrine.
