import assert from 'node:assert/strict'
import test from 'node:test'
import { dividirNegrito, textoSemMarcas } from './textoComNegrito.js'
import { DOCUMENTOS_LEGAIS, ABAS_LEGAIS } from '../dados/textosLegais.js'

test('texto sem asteriscos vira um pedaço só, sem negrito', () => {
  assert.deepEqual(dividirNegrito('Olá, bairro.'), [{ texto: 'Olá, bairro.', negrito: false }])
})

test('o trecho entre ** vira negrito', () => {
  assert.deepEqual(dividirNegrito('Pague por **Pix**, à vista.'), [
    { texto: 'Pague por ', negrito: false },
    { texto: 'Pix', negrito: true },
    { texto: ', à vista.', negrito: false },
  ])
})

test('negrito no começo não cria pedaço vazio', () => {
  assert.deepEqual(dividirNegrito('**Atenção:** leia.'), [
    { texto: 'Atenção:', negrito: true },
    { texto: ' leia.', negrito: false },
  ])
})

test('texto vazio ou que não é texto devolve lista vazia', () => {
  assert.deepEqual(dividirNegrito(''), [])
  assert.deepEqual(dividirNegrito(undefined), [])
  assert.deepEqual(dividirNegrito(42), [])
})

test('textoSemMarcas tira os asteriscos', () => {
  assert.equal(textoSemMarcas('**Reembolso integral** se recusado.'), 'Reembolso integral se recusado.')
})

// Junta todos os textos (strings) de um objeto, em qualquer profundidade.
// Recebe um valor qualquer. Devolve uma lista de strings.
function todosOsTextos(valor) {
  if (typeof valor === 'string') return [valor]
  if (Array.isArray(valor)) return valor.flatMap(todosOsTextos)
  if (valor && typeof valor === 'object') return Object.values(valor).flatMap(todosOsTextos)
  return []
}

test('os textos legais não têm aviso de teste, rascunho nem campos em colchetes', () => {
  for (const texto of todosOsTextos(DOCUMENTOS_LEGAIS)) {
    assert.equal(/ambiente de teste|simulad|rascunho/i.test(texto), false, texto)
    assert.equal(/\[[^\]]*\]/.test(texto), false, texto)
  }
})

test('cada aba aponta para um documento e os ids das seções não se repetem', () => {
  for (const aba of ABAS_LEGAIS) {
    const documento = DOCUMENTOS_LEGAIS[aba.id]
    assert.ok(documento, `falta o documento ${aba.id}`)
    const ids = documento.secoes.map((secao) => secao.id)
    assert.equal(new Set(ids).size, ids.length, `id repetido em ${aba.id}`)
  }
})
