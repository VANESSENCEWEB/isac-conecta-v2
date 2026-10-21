// =============================================================================
// AVALIAR A IA DE VERDADE nos exemplos (hoje 21) (meta do doc 05: 85% na categoria)
//
// Como rodar (no terminal, na pasta do projeto). A chave fica só no terminal,
// nunca num arquivo:
//
//   LLM_API_KEY=sua-chave deno run --node-modules-dir=none --allow-net --allow-env \
//     supabase/functions/classificar-anuncio/testes/avaliar-ia.ts
//
// Opcional: LLM_MODEL e LLM_BASE_URL (padrão: Groq, llama-3.3-70b-versatile).
// =============================================================================

import { chamarIA, MODELO_PADRAO, URL_BASE_PADRAO } from '../chamar-ia.ts'
import { validarItem } from '../validar.ts'
import { EXEMPLOS } from './exemplos.ts'

const chave = Deno.env.get('LLM_API_KEY')
if (!chave) {
  console.log('Faltou a chave. Rode assim: LLM_API_KEY=sua-chave deno run ... avaliar-ia.ts')
  Deno.exit(1)
}

const config = {
  chave,
  modelo: Deno.env.get('LLM_MODEL') || MODELO_PADRAO,
  urlBase: Deno.env.get('LLM_BASE_URL') || URL_BASE_PADRAO,
}

// Manda todos de uma vez (o mesmo lote que a função mandaria)
const mensagens = EXEMPLOS.map((exemplo, indice) => ({ indice, texto: exemplo.texto }))
const itens = await chamarIA(mensagens, config)

let acertosAnuncio = 0
let anunciosEsperados = 0
let acertosCategoria = 0
let alertasCertos = 0
let alertasEsperados = 0

console.log(`\nModelo: ${config.modelo}\n`)

EXEMPLOS.forEach((exemplo, indice) => {
  const cru = itens.find((item) => Number(item?.indice) === indice)
  const item = cru ? validarItem(cru, exemplo.texto, indice) : null
  const ehAnuncio = item !== null
  const esperado = exemplo.esperado

  if (ehAnuncio === esperado.eh_anuncio) acertosAnuncio++
  if (esperado.eh_anuncio && esperado.categoria) {
    anunciosEsperados++
    if (item?.categoria === esperado.categoria) acertosCategoria++
  }
  if (esperado.tem_alerta) {
    alertasEsperados++
    if (item?.alerta) alertasCertos++
  }

  const marca = ehAnuncio === esperado.eh_anuncio && (!esperado.categoria || item?.categoria === esperado.categoria) ? '✔' : '✘'
  console.log(`${marca} ${String(indice + 1).padStart(2)} · ${(item?.categoria ?? '-').padEnd(11)} · ${exemplo.texto.slice(0, 50)}`)
})

const porcento = (a: number, b: number) => (b === 0 ? 100 : Math.round((a / b) * 100))
console.log(`
É ou não é anúncio: ${acertosAnuncio}/${EXEMPLOS.length} (${porcento(acertosAnuncio, EXEMPLOS.length)}%)
Categoria certa:    ${acertosCategoria}/${anunciosEsperados} (${porcento(acertosCategoria, anunciosEsperados)}%)  meta: 85%
Alertas de golpe:   ${alertasCertos}/${alertasEsperados}
`)
