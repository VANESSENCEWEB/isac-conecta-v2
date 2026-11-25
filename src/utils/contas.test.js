// Testes de src/utils/contas.js
// Como rodar: node --test src/utils/contas.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { erroDaSuspensao, estaSuspensa, lerBuscaDeConta, linkDaSenhaProvisoria, linkDoAviso, textoDaSuspensao } from './contas.js'

const AGORA = new Date('2026-10-26T12:00:00Z')

test('estaSuspensa olha a data do fim (e "infinity" é sem prazo)', () => {
  assert.equal(estaSuspensa(null, AGORA), false)
  assert.equal(estaSuspensa('2026-10-20T00:00:00Z', AGORA), false)
  assert.equal(estaSuspensa('2026-11-02T00:00:00Z', AGORA), true)
  assert.equal(estaSuspensa('infinity', AGORA), true)
})

test('textoDaSuspensao escreve a data ou "sem prazo"', () => {
  assert.equal(textoDaSuspensao('infinity'), 'sem prazo')
  assert.match(textoDaSuspensao('2026-11-02T15:00:00Z'), /^até \d{2}\/11\/2026$/)
})

test('erroDaSuspensao pede prazo e motivo', () => {
  assert.equal(erroDaSuspensao({ dias: 3, motivo: 'Golpe' }), 'Escolha o prazo.')
  assert.match(erroDaSuspensao({ dias: 7, motivo: ' ' }), /Escreva o motivo/)
  assert.equal(erroDaSuspensao({ dias: null, motivo: 'Golpe confirmado.' }), '')
  assert.match(erroDaSuspensao({ dias: 30, motivo: 'a'.repeat(301) }), /300/)
})

test('linkDoAviso põe o 55 e codifica a mensagem', () => {
  const link = linkDoAviso('81999001001', 'Ana Paula')
  assert.ok(link.startsWith('https://wa.me/5581999001001?text='))
  assert.ok(decodeURIComponent(link).includes('Olá, Ana!'))
  assert.equal(linkDoAviso('123', 'Ana'), '')
})

test('lerBuscaDeConta separa telefone de nome e limpa símbolos', () => {
  assert.deepEqual(lerBuscaDeConta('(81) 99900-1001'), { tipo: 'telefone', valor: '81999001001' })
  assert.deepEqual(lerBuscaDeConta('+55 81 99900-1001'), { tipo: 'telefone', valor: '81999001001' })
  assert.deepEqual(lerBuscaDeConta('Ana*,'), { tipo: 'nome', valor: 'Ana' })
  assert.deepEqual(lerBuscaDeConta('a'), { tipo: '', valor: 'a' })
})

test('linkDaSenhaProvisoria põe o 55, a senha e o caminho para trocar, e codifica a mensagem', () => {
  const link = linkDaSenhaProvisoria('81999001001', 'Maria Souza', 'K7QM4TXD9H')
  assert.ok(link.startsWith('https://wa.me/5581999001001?text='))

  const texto = decodeURIComponent(link.split('?text=')[1])
  assert.ok(texto.startsWith('Olá, Maria!'))
  assert.ok(texto.includes('K7QM4TXD9H'))
  assert.ok(texto.includes('Trocar senha'))
  assert.ok(!link.includes(' '), 'o texto precisa estar codificado')
})

test('linkDaSenhaProvisoria devolve vazio sem telefone válido ou sem senha', () => {
  assert.equal(linkDaSenhaProvisoria('123', 'Maria', 'K7QM4TXD9H'), '')
  assert.equal(linkDaSenhaProvisoria('81999001001', 'Maria', ''), '')
  assert.equal(linkDaSenhaProvisoria('81999001001', 'Maria', undefined), '')
})
