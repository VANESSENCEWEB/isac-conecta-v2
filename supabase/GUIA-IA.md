# Guia do motor de IA · Etapa 7 (parte do servidor)

A Edge Function `classificar-anuncio` recebe o texto bagunçado (colado ou o `.txt` do WhatsApp) e devolve rascunhos de anúncio para a tela de Revisão. **Ela não grava nada no banco:** quem publica é a pessoa, depois de revisar (RN05).

## Como funciona, em 6 passos

```
texto ─▶ 1. separar mensagens (tira o nome de quem escreveu)
       ─▶ 2. pré-filtro (conversa comum nem sai do servidor)
       ─▶ 3. IA, em lotes de 20 (Groq, plano grátis)
       ─▶ 4. validar cada campo (o que vier torto é corrigido)
       ─▶ 5. alertas de golpe e itens proibidos (regras próprias, SEMPRE)
       ─▶ 6. repetidos (na conversa e nos seus anúncios dos últimos 30 dias)
```

**Plano B:** se a chave faltar, o plano grátis acabar ou a IA cair, o **motor local** (regras, sem IA) monta os rascunhos. A resposta avisa `"fonte": "local"`, e a tela pode mostrar "IA indisponível, confira com atenção". A demo nunca para.

## Os arquivos

| Arquivo | O que faz |
|---|---|
| `functions/classificar-anuncio/index.ts` | A porta de entrada: confere o login, o tamanho (até 8.000 caracteres) e busca os seus anúncios recentes |
| `processar.ts` | Junta tudo, na ordem acima |
| `separar-mensagens.ts` | Lê o `.txt` do Android e do iPhone (em português e em inglês), tira nomes, e-mail e CPF |
| `motor-local.ts` | As regras: pré-filtro, plano B, preço, WhatsApp, categoria, bairro, golpe e proibidos |
| `prompt.ts` | O texto que vai para a IA, com número de versão (hoje 1.1) |
| `chamar-ia.ts` | Fala com a IA no "formato OpenAI" (Groq, OpenRouter, OpenAI...) |
| `validar.ts` | Confere o que a IA devolveu |
| `duplicados.ts` | Junta os anúncios repetidos |
| `testes/motor.test.ts` | 46 testes automáticos (sem internet: uma "IA falsa" responde) |
| `testes/avaliar-ia.ts` | Mede a IA de verdade nos 21 exemplos (meta: 85% na categoria) |

## Por que a Groq (decisão D14)

- **Grátis e sem cartão:** cerca de 1.000 chamadas por dia no modelo padrão. Para a demo e os testes, sobra.
- **Não usa os dados para treinar** no plano grátis. O Gemini grátis usa, e as mensagens do grupo têm dados de moradores (LGPD).
- **Formato OpenAI:** para trocar de serviço, mude só os secrets `LLM_BASE_URL` e `LLM_MODEL`. Não precisa mudar código.

## Passo a passo para ligar a IA

### 1. Criar a chave da Groq (grátis)
1. Entre em **console.groq.com** e faça login (pode ser com o Google).
2. Menu **API Keys** → **Create API Key** → dê o nome `isac-conecta`.
3. Copie a chave. **Ela aparece uma vez só.** Não cole em nenhum arquivo do projeto.

### 2. Guardar a chave no Supabase (como *secret*)
1. No painel do Supabase: **Edge Functions** → **Secrets**.
2. **Add new secret:** nome `LLM_API_KEY`, valor = a chave da Groq → **Save**.
3. (Opcional) `LLM_MODEL` = `openai/gpt-oss-120b`, que já é o padrão. O antigo `llama-3.3-70b-versatile` foi desligado pela Groq em 16/ago/2026 e dá **erro 404**: se esse nome estiver nos secrets, troque ou apague o `LLM_MODEL`.

### 3. Publicar a função (no terminal, na pasta `isac-conecta-v2`)
```bash
npx supabase login                       # abre o navegador para você autorizar
npx supabase link --project-ref SEU_REF  # SEU_REF = o código na URL do painel: supabase.com/dashboard/project/SEU_REF
npx supabase functions deploy classificar-anuncio
```
Depois disso, ela aparece em **Edge Functions** no painel.

### 4. Testar
**Sem chave e sem internet** (o motor local e as regras):
```bash
node --test --experimental-strip-types "supabase/functions/classificar-anuncio/testes/*.test.ts"
```
Devem aparecer **42 pass, 0 fail**.

**A IA de verdade nos 21 exemplos** (a chave fica só no terminal):
```bash
LLM_API_KEY=sua-chave npx deno run --node-modules-dir=none --allow-net --allow-env \
  supabase/functions/classificar-anuncio/testes/avaliar-ia.ts
```
Mostra cada exemplo com ✔ ou ✘ e a porcentagem de acerto.

## Para o front (telas de Publicar, Etapa 7)

```js
// src/services/ia.js
// Manda o texto para a IA. Devolve { fonte, resumo, itens } ou lança um erro com mensagem clara.
export async function classificarTexto(texto) {
  const { data, error } = await obterSupabase().functions.invoke('classificar-anuncio', { body: { texto } })
  if (error) throw new Error('Não conseguimos analisar agora. Tente de novo.')
  return data
}
```

**O que volta:**
```json
{
  "versao_prompt": "1.1",
  "fonte": "ia",
  "resumo": { "mensagens_lidas": 3, "anuncios": 2, "para_revisar": 1, "ignoradas": 1 },
  "itens": [
    {
      "indice": 1, "categoria": "produtos", "titulo": "Fogão 4 bocas seminovo",
      "descricao": "...", "preco": 250, "tipo_preco": "valor", "whatsapp": "81999001001",
      "bairro": "Vila Social", "alerta": null, "confianca": 0.93,
      "grupo_duplicado": null, "repetido_na_conversa": false, "ja_publicado_id": null,
      "texto_original": "Vendo fogão 4 bocas seminovo 250 zap..."
    }
  ],
  "ignoradas": [
    { "indice": 0, "texto": "Bom dia, grupo! Alguém viu um cachorro?", "motivo": "conversa" }
  ]
}
```

- **`ignoradas`**: as mensagens que não viraram anúncio (até 300), sem o nome de quem escreveu. `motivo: "conversa"` = o pré-filtro viu que é conversa comum; `"ia"` = a IA leu e achou que não é anúncio. A tela mostra em "Conferir conversas ignoradas".

**Modo "É anúncio"**: quando a pessoa marca uma mensagem ignorada, o front chama de novo com `{ texto, forcar_anuncio: true }`. A função trata o texto inteiro como **um** anúncio, chama a IA e devolve **um** item. Se nem a IA achar anúncio, devolve o rascunho das regras com confiança baixa ("confira tudo").

**Limite da IA grátis** (D17): cada morador tem 10 análises com IA por dia (mude com o secret opcional `LIMITE_IA_POR_DIA`). Passou disso, a função responde do mesmo jeito, mas com o motor local, e manda `limite_ia: { atingido: true, por_dia: 10 }`. A tela Processando avisa "Você já usou as 10 análises com IA de hoje". Moderação e comércio verificado não têm limite. A contagem fica na tabela `uso_ia` (migration 007); se ela ainda não existir, a IA segue liberada.

**Modo convites** (só moderador, decisão D15): o front chama com `{ texto, modo: 'convites' }`. A função confere no banco se quem chamou é moderador (senão, erro 403). Cada item volta com `nome_no_grupo` (como a pessoa aparece no grupo, sem o "~ ") e `telefone_do_autor` (quando o "nome" é um telefone, de quem não tem nome no WhatsApp). As ignoradas também trazem `nome_no_grupo`. **O nome nunca vai para a IA**: ele fica guardado só dentro da função e volta direto para o moderador. Fora desse modo, o nome não aparece em lugar nenhum da resposta (há teste para isso). Os itens seguem para a tabela `convites` (veja `supabase/GUIA-BANCO.md`).

- **`resumo`** alimenta os contadores da tela Processando (lidas, anúncios, para revisar).
- **`alerta`** preenchido → card com a etiqueta vermelha "Possível golpe".
- **`repetido_na_conversa`** → etiqueta amarela "Repetido · agrupado".
- **`ja_publicado_id`** → aviso "Você já publicou um anúncio parecido".
- **`categoria: null`** → a pessoa escolhe na Revisão.
- **`confianca` abaixo de 0,6** → mostrar "confira" no campo.

## Segurança e LGPD (o que já está garantido)

- A chave da IA fica **só** no *secret* do Supabase. O front nunca vê.
- **Só quem está logado** usa a função. A chave anon sozinha não basta.
- **Nomes de quem escreveu nunca vão para a IA.** E-mail e CPF são escondidos. Conversa comum nem sai do servidor. Os testes conferem isso.
- O log da função registra só contagens e erros, **nunca o texto das pessoas**.
- **O alerta de golpe não depende só da IA:** as regras próprias rodam sempre e somam ao que a IA disser.
- **Conversas reais** (como a exportação do grupo) **não entram no repositório.** Os 21 exemplos são fictícios (o do IPTV veio de um grupo real, sem nome e sem contato).
