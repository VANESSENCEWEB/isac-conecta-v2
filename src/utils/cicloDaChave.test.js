import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CODIGO_ANTIGO,
  CODIGO_NOVO,
  FASES,
  codigoDigitado,
  duracaoDaFase,
  intervaloDaLetra,
  passoDaFase,
  proximaFase,
} from './cicloDaChave.js'

test('as fases seguem a história e a última volta para a primeira', () => {
  assert.equal(proximaFase('digitando'), 'conferindo')
  assert.equal(proximaFase('conferindo'), 'aberto')
  assert.equal(proximaFase('aberto'), 'novo')
  assert.equal(proximaFase('novo'), 'digitando')
  assert.equal(proximaFase('qualquer'), 'digitando')
})

test('a volta inteira dura menos de 10 segundos', () => {
  const total = FASES.reduce((soma, fase) => soma + fase.ms, 0)
  assert.ok(total < 10000, `durou ${total} ms`)
  assert.equal(duracaoDaFase('inexistente'), 0)
})

test('o código termina de ser digitado antes da fase acabar', () => {
  const tempoDigitando = intervaloDaLetra(CODIGO_ANTIGO) * CODIGO_ANTIGO.length
  assert.ok(tempoDigitando < duracaoDaFase('digitando'))
})

test('codigoDigitado corta no tanto de letras, sem passar dos limites', () => {
  assert.equal(codigoDigitado(CODIGO_ANTIGO, 0), '')
  assert.equal(codigoDigitado(CODIGO_ANTIGO, 4), 'K7QM')
  assert.equal(codigoDigitado(CODIGO_ANTIGO, 99), CODIGO_ANTIGO)
  assert.equal(codigoDigitado(CODIGO_ANTIGO, -3), '')
})

test('cada fase acende o passo certo da legenda', () => {
  assert.equal(passoDaFase('digitando'), 1)
  assert.equal(passoDaFase('conferindo'), 1)
  assert.equal(passoDaFase('aberto'), 2)
  assert.equal(passoDaFase('novo'), 3)
})

test('os códigos de exemplo têm o formato real (12 letras e números em 3 blocos)', () => {
  for (const codigo of [CODIGO_ANTIGO, CODIGO_NOVO]) {
    assert.match(codigo, /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/)
  }
})
