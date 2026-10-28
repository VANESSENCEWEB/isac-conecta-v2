// =============================================================================
// CHAMAR A IA
// Usa o "formato OpenAI" de chat (POST /chat/completions), que vários serviços aceitam:
// Groq (padrão, plano grátis), OpenRouter, Cerebras, OpenAI...
// Para trocar de serviço, mude só os secrets LLM_BASE_URL e LLM_MODEL.
// =============================================================================

import { PROMPT_DO_SISTEMA, montarPedido } from './prompt.ts'

export type ConfigIA = {
  chave: string     // LLM_API_KEY (secret, nunca no código)
  modelo: string    // LLM_MODEL
  urlBase: string   // LLM_BASE_URL
  tempoLimiteMs?: number
  buscar?: typeof fetch // dá para trocar nos testes, para não chamar a internet
}

export const URL_BASE_PADRAO = 'https://api.groq.com/openai/v1'
// A Groq desligou o llama-3.3-70b-versatile em 16/ago/2026 (por isso o erro 404).
// O substituto que ela recomenda é o gpt-oss-120b. Para trocar, use o secret LLM_MODEL.
export const MODELO_PADRAO = 'openai/gpt-oss-120b'

// Lê o JSON da resposta, mesmo se a IA mandar ```json ... ``` em volta.
export function lerJSONDaResposta(conteudo: string): Record<string, unknown>[] {
  const semCercas = conteudo.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
  const inicio = semCercas.indexOf('{')
  const fim = semCercas.lastIndexOf('}')
  if (inicio === -1 || fim === -1) throw new Error('A IA não devolveu JSON')

  const dados = JSON.parse(semCercas.slice(inicio, fim + 1))
  if (!Array.isArray(dados?.itens)) throw new Error('O JSON da IA não tem a lista "itens"')
  return dados.itens
}

// Manda um lote de mensagens para a IA.
// Devolve a lista de itens crus (ainda sem validar: quem valida é o validar.ts).
// Se der erro (sem internet, chave errada, limite do plano), lança o erro: quem chamou usa o plano B.
export async function chamarIA(
  mensagens: { indice: number; texto: string }[],
  config: ConfigIA,
): Promise<Record<string, unknown>[]> {
  const buscar = config.buscar ?? fetch
  const controle = new AbortController()
  const relogio = setTimeout(() => controle.abort(), config.tempoLimiteMs ?? 25_000)

  try {
    const resposta = await buscar(`${config.urlBase}/chat/completions`, {
      method: 'POST',
      signal: controle.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.chave}`,
      },
      body: JSON.stringify({
        model: config.modelo,
        temperature: 0,                            // respostas estáveis: a mesma entrada dá a mesma saída
        response_format: { type: 'json_object' },  // pede JSON puro
        messages: [
          { role: 'system', content: PROMPT_DO_SISTEMA },
          { role: 'user', content: montarPedido(mensagens) },
        ],
      }),
    })

    if (!resposta.ok) {
      // Não repassa o corpo do erro: pode ter detalhes da conta. Só o código.
      throw new Error(`A IA respondeu com erro ${resposta.status}`)
    }

    const dados = await resposta.json()
    return lerJSONDaResposta(dados?.choices?.[0]?.message?.content ?? '')
  } finally {
    clearTimeout(relogio)
  }
}
