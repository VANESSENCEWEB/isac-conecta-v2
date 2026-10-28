import assert from 'node:assert/strict'
import test from 'node:test'
import { cortarGuardandoOFim, cortarTexto } from './cortarTexto.js'

test('não mexe no texto que cabe no limite', () => {
  const resultado = cortarTexto('vendo fogão', 8000)
  assert.equal(resultado.cortou, false)
  assert.equal(resultado.texto, 'vendo fogão')
  assert.equal(resultado.total, 'vendo fogão'.length)
})

test('corta em 8.000 e avisa', () => {
  const grande = 'a'.repeat(8001)
  const resultado = cortarTexto(grande)
  assert.equal(resultado.cortou, true)
  assert.equal(resultado.texto.length, 8000)
  assert.equal(resultado.total, 8001)
})

test('trata texto vazio', () => {
  const resultado = cortarTexto(null, 10)
  assert.deepEqual(resultado, { texto: '', cortou: false, total: 0 })
})

test('guarda o fim (as mensagens mais novas), começando numa linha inteira', () => {
  const linhas = ['[1] velha'.padEnd(20, 'x'), '[2] meio'.padEnd(20, 'y'), '[3] nova'.padEnd(20, 'z')]
  const resultado = cortarGuardandoOFim(linhas.join('\n'), 30)
  assert.equal(resultado.cortou, true)
  assert.equal(resultado.doFim, true)
  assert.equal(resultado.texto, linhas[2])
  assert.deepEqual(cortarGuardandoOFim('curto', 30), { texto: 'curto', cortou: false, total: 5 })
})
