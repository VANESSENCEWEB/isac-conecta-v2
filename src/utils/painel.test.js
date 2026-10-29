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

// ---- Painel de gestão (séries e avisos) ----
import { avisosDoPainel, rotuloDoDia, rotuloDoMes, somarCampo, variacao } from './painel.js'

const dias = (valores) => valores.map((n, i) => ({ dia: `2026-10-${String(i + 1).padStart(2, '0')}`, anuncios: n, importados: n }))

test('somarCampo soma e ignora valores vazios', () => {
  assert.equal(somarCampo([{ anuncios: 2 }, { anuncios: null }, { anuncios: '3' }], 'anuncios'), 5)
  assert.equal(somarCampo(null, 'anuncios'), 0)
})

test('variacao compara os últimos 7 dias com os 7 anteriores', () => {
  const lista = dias([1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2])
  assert.deepEqual(variacao(lista, 'anuncios'), { atual: 14, anterior: 7, porcento: 100 })
  assert.equal(variacao(dias([0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]), 'anuncios').porcento, null)
})

test('rótulos curtos de dia e mês', () => {
  assert.equal(rotuloDoDia('2026-10-28'), '28/10')
  assert.equal(rotuloDoMes('2026-10-01'), 'out')
  assert.equal(rotuloDoMes('lixo'), '')
})

test('avisosDoPainel: fila antiga, denúncia e dias sem importar, os graves primeiro', () => {
  const painel = { na_fila: 3, anuncios_denunciados: 1, pedem_ajuste: 0 }
  const avisos = avisosDoPainel(painel, { fila_mais_antiga_horas: 50, por_dia: dias([1, 0, 0, 0]) })
  assert.deepEqual(avisos.map((a) => a.id), ['fila', 'denuncias', 'importacao'])
  assert.equal(avisos[0].nivel, 'alerta')
  assert.match(avisos[0].texto, /há 2 dia/)
  assert.match(avisos[2].texto, /3 dias sem importar/)
})

test('avisosDoPainel: tudo em dia não gera aviso', () => {
  const painel = { na_fila: 0, anuncios_denunciados: 0, pedem_ajuste: 0 }
  assert.deepEqual(avisosDoPainel(painel, { por_dia: dias([1, 2]) }), [])
  assert.deepEqual(avisosDoPainel(null, null), [])
})
