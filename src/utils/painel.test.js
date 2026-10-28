// Testes de src/utils/painel.js
// Como rodar: node --test src/utils/painel.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { barrasDasCategorias, comerciosParaAMeta, progressoDaMeta } from './painel.js'

test('progressoDaMeta calcula a barra e o que falta', () => {
  assert.deepEqual(progressoDaMeta(500, 2000), { porcento: 25, porcentoReal: 25, falta: 1500 })
  assert.deepEqual(progressoDaMeta(2600, 2000), { porcento: 100, porcentoReal: 130, falta: 0 })
  assert.equal(progressoDaMeta(null).porcento, 0)
})

test('comerciosParaAMeta usa o Mensal de R$ 30', () => {
  assert.equal(comerciosParaAMeta(1500), 50)
  assert.equal(comerciosParaAMeta(10), 1)
  assert.equal(comerciosParaAMeta(0), 0)
})

test('barrasDasCategorias compara com a maior', () => {
  const barras = barrasDasCategorias([{ slug: 'a', anuncios: 4 }, { slug: 'b', anuncios: 1 }, { slug: 'c', anuncios: 0 }])
  assert.deepEqual(barras.map((b) => b.largura), [100, 25, 0])
  assert.deepEqual(barrasDasCategorias([{ slug: 'a', anuncios: 0 }]).map((b) => b.largura), [0])
})
