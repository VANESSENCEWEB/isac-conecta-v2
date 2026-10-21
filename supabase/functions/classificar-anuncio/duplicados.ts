// =============================================================================
// ANÚNCIOS REPETIDOS (RN04)
// No grupo, a mesma pessoa repete o anúncio vários dias seguidos.
// Aqui juntamos os iguais num "grupo" e marcamos os que já existem no app.
// =============================================================================

import { normalizar, type Rascunho } from './motor-local.ts'

// Um anúncio que a pessoa já tem no app (últimos 30 dias), vindo do banco.
export type AnuncioRecente = { id: string; titulo: string; preco: number | null; whatsapp: string | null }

// O rascunho com as informações de repetição.
export type RascunhoFinal = Rascunho & {
  grupo_duplicado: string | null  // mesmo valor = mesmo anúncio repetido
  repetido_na_conversa: boolean   // true do 2º em diante: a Revisão mostra "Repetido · agrupado"
  ja_publicado_id: string | null  // id do anúncio igual que a pessoa já tem no app
}

// Palavras do título, sem acento e sem palavras curtas ("de", "4").
function palavras(titulo: string): Set<string> {
  return new Set(normalizar(titulo).split(/[^a-z0-9]+/).filter((palavra) => palavra.length > 2))
}

// Quanto dois títulos se parecem, de 0 a 1 (palavras em comum ÷ palavras no total).
export function semelhanca(a: string, b: string): number {
  const pa = palavras(a)
  const pb = palavras(b)
  if (pa.size === 0 || pb.size === 0) return 0
  const comum = [...pa].filter((palavra) => pb.has(palavra)).length
  return comum / new Set([...pa, ...pb]).size
}

// Dois anúncios são "o mesmo"?
// Títulos muito parecidos E (mesmo preço OU mesmo WhatsApp).
function ehOMesmo(a: { titulo: string; preco: number | null; whatsapp: string | null }, b: typeof a): boolean {
  if (semelhanca(a.titulo, b.titulo) < 0.6) return false
  const mesmoPreco = a.preco !== null && a.preco === b.preco
  const mesmoContato = a.whatsapp !== null && a.whatsapp === b.whatsapp
  return mesmoPreco || mesmoContato
}

// Marca os repetidos.
// Recebe os rascunhos da conversa e os anúncios recentes da pessoa.
export function marcarRepetidos(rascunhos: Rascunho[], recentes: AnuncioRecente[]): RascunhoFinal[] {
  const finais: RascunhoFinal[] = []

  for (const rascunho of rascunhos) {
    const igualAnterior = finais.find((outro) => ehOMesmo(rascunho, outro))
    const jaPublicado = recentes.find((anuncio) => ehOMesmo(rascunho, anuncio))

    let grupo = igualAnterior?.grupo_duplicado ?? null
    if (igualAnterior && !grupo) {
      grupo = crypto.randomUUID()
      igualAnterior.grupo_duplicado = grupo // o primeiro também entra no grupo
    }

    finais.push({
      ...rascunho,
      grupo_duplicado: grupo,
      repetido_na_conversa: Boolean(igualAnterior),
      ja_publicado_id: jaPublicado?.id ?? null,
    })
  }

  return finais
}
