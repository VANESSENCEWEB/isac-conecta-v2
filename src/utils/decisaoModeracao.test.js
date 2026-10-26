// Testes de src/utils/decisaoModeracao.js
// Como rodar: node --test src/utils/decisaoModeracao.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { erroDaDecisao, LIMITE_MENSAGEM, modeloDoMotivo, MOTIVOS, tempoNaFila } from './decisaoModeracao.js'

test('aprovar não pede motivo', () => {
  assert.equal(erroDaDecisao({ acao: 'aprovar' }), '')
})

test('pedir ajuste e recusar pedem motivo da lista e mensagem (RF33)', () => {
  assert.match(erroDaDecisao({ acao: 'recusar' }), /motivo/)
  assert.match(erroDaDecisao({ acao: 'recusar', motivo: 'Inventado', mensagem: 'x' }), /lista/)
  assert.match(erroDaDecisao({ acao: 'ajuste', motivo: MOTIVOS.ajuste[0], mensagem: '   ' }), /mensagem/)
  assert.equal(erroDaDecisao({ acao: 'ajuste', motivo: MOTIVOS.ajuste[0], mensagem: 'Coloque o bairro.' }), '')
  assert.match(erroDaDecisao({ acao: 'recusar', motivo: MOTIVOS.recusar[0], mensagem: 'x'.repeat(501) }), /500/)
})

test('ação inventada é barrada', () => {
  assert.notEqual(erroDaDecisao({ acao: 'destacar' }), '')
})

test('todos os motivos cabem no banco (120 caracteres)', () => {
  for (const motivo of [...MOTIVOS.ajuste, ...MOTIVOS.recusar]) {
    assert.ok(motivo.length <= 120, motivo)
  }
})

test('tempo na fila em minutos, horas e dias', () => {
  const agora = new Date('2026-10-23T12:00:00Z')
  assert.equal(tempoNaFila('2026-10-23T11:55:00Z', agora), 'há 5 min')
  assert.equal(tempoNaFila('2026-10-23T09:00:00Z', agora), 'há 3 h')
  assert.equal(tempoNaFila('2026-10-22T11:00:00Z', agora), 'há 1 dia')
  assert.equal(tempoNaFila('2026-10-20T12:00:00Z', agora), 'há 3 dias')
})

test('todo motivo (menos "Outro") tem mensagem pronta, e ela cabe no banco', () => {
  for (const motivo of [...MOTIVOS.ajuste, ...MOTIVOS.recusar]) {
    const modelo = modeloDoMotivo(motivo)

    if (motivo === 'Outro motivo') {
      assert.equal(modelo, '')
      continue
    }

    assert.ok(modelo.length > 20, motivo)
    assert.ok(modelo.length <= LIMITE_MENSAGEM, motivo)
  }
})

test('"Retirar do ar" (denúncias) usa os motivos de Recusar e pede motivo e mensagem', () => {
  assert.deepEqual(MOTIVOS.retirar, MOTIVOS.recusar)
  assert.equal(erroDaDecisao({ acao: 'retirar' }), 'Escolha o motivo.')
  assert.equal(erroDaDecisao({ acao: 'retirar', motivo: 'Possível golpe', mensagem: 'Retiramos por segurança.' }), '')
})
