// =============================================================================
// PROCESSAR: junta todas as peças, na ordem do docs/05-motor-de-ia.md
//
//   texto → separar mensagens → pré-filtro → IA (em lotes) → validar
//         → (se a IA falhar: motor local) → repetidos → resposta
//
// Não usa nada do Deno nem do Supabase: dá para testar no Node.
// Quem fala com a internet e com o banco é o index.ts.
// =============================================================================

import { separarMensagens, type Mensagem } from './separar-mensagens.ts'
import { rascunhoLocal, valeMandarParaIA, type Rascunho } from './motor-local.ts'
import { validarItem } from './validar.ts'
import { marcarRepetidos, type AnuncioRecente, type RascunhoFinal } from './duplicados.ts'
import { chamarIA, type ConfigIA } from './chamar-ia.ts'
import { VERSAO_PROMPT } from './prompt.ts'

export const LIMITE_DE_CARACTERES = 8000 // doc 05: para não estourar o custo
const MENSAGENS_POR_LOTE = 20            // lotes pequenos cabem no limite por minuto do plano grátis

export type Resultado = {
  versao_prompt: string
  fonte: 'ia' | 'local' | 'misto'   // de onde vieram os rascunhos (a tela pode avisar "IA indisponível")
  resumo: {
    mensagens_lidas: number   // os contadores da tela Processando
    anuncios: number
    para_revisar: number      // com alerta
    ignoradas: number         // conversa comum, perguntas
  }
  itens: (RascunhoFinal & { texto_original: string })[]
}

// Divide uma lista em pedaços de "tamanho" itens.
function emLotes<T>(lista: T[], tamanho: number): T[][] {
  const lotes: T[][] = []
  for (let i = 0; i < lista.length; i += tamanho) lotes.push(lista.slice(i, i + tamanho))
  return lotes
}

// Analisa um lote: tenta a IA; se falhar, usa o motor local.
async function analisarLote(lote: Mensagem[], configIA: ConfigIA | null): Promise<{ rascunhos: Rascunho[]; usouIA: boolean }> {
  if (configIA) {
    try {
      const itens = await chamarIA(lote, configIA)
      const rascunhos: Rascunho[] = []
      for (const mensagem of lote) {
        const item = itens.find((possivel) => Number(possivel?.indice) === mensagem.indice)
        const validado = item ? validarItem(item, mensagem.texto, mensagem.indice) : null
        if (validado) rascunhos.push(validado)
      }
      return { rascunhos, usouIA: true }
    } catch (erro) {
      // Só o motivo, nunca o conteúdo das mensagens (LGPD)
      console.warn('IA indisponível, usando o motor local:', (erro as Error).message)
    }
  }

  const rascunhos = lote.map((mensagem) => rascunhoLocal(mensagem.indice, mensagem.texto)).filter((r) => r.eh_anuncio)
  return { rascunhos, usouIA: false }
}

// Função principal.
// Recebe o texto, a configuração da IA (null = só motor local) e os anúncios recentes da pessoa.
export async function processarTexto(texto: string, configIA: ConfigIA | null, recentes: AnuncioRecente[] = []): Promise<Resultado> {
  const mensagens = separarMensagens(texto.slice(0, LIMITE_DE_CARACTERES))

  // Pré-filtro: conversa comum nem vai para a IA
  const candidatas = mensagens.filter((mensagem) => valeMandarParaIA(mensagem.texto))

  let usouIA = 0
  let usouLocal = 0
  const rascunhos: Rascunho[] = []

  // Um lote por vez (não em paralelo), para respeitar o limite por minuto do plano grátis
  for (const lote of emLotes(candidatas, MENSAGENS_POR_LOTE)) {
    const resultado = await analisarLote(lote, configIA)
    rascunhos.push(...resultado.rascunhos)
    if (resultado.usouIA) usouIA++
    else usouLocal++
  }

  const textoDe = new Map(mensagens.map((mensagem) => [mensagem.indice, mensagem.texto]))
  const itens = marcarRepetidos(rascunhos, recentes).map((item) => ({
    ...item,
    texto_original: textoDe.get(item.indice) ?? '',
  }))

  return {
    versao_prompt: VERSAO_PROMPT,
    fonte: usouIA > 0 && usouLocal > 0 ? 'misto' : usouIA > 0 ? 'ia' : 'local',
    resumo: {
      mensagens_lidas: mensagens.length,
      anuncios: itens.filter((item) => !item.repetido_na_conversa).length,
      para_revisar: itens.filter((item) => item.alerta !== null).length,
      ignoradas: mensagens.length - itens.length,
    },
    itens,
  }
}
