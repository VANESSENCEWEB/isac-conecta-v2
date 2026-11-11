// Testes de src/utils/codigoRecuperacao.js
// Como rodar: node --test src/utils/codigoRecuperacao.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { codigoCompleto, erroDoCodigo, limparCodigo, mascararCodigo, mensagemDeGerarCodigo } from './codigoRecuperacao.js'

test('limparCodigo tira hífen e espaço, põe maiúsculas e corta em 12', () => {
  assert.equal(limparCodigo('k7qm-4txd-9hwb'), 'K7QM4TXD9HWB')
  assert.equal(limparCodigo(' K7QM 4TXD 9HWB '), 'K7QM4TXD9HWB')
  assert.equal(limparCodigo('K7QM4TXD9HWBXXXX'), 'K7QM4TXD9HWB')
  assert.equal(limparCodigo(null), '')
  assert.equal(limparCodigo('<b>ab</b>'), 'BABB')
})

test('mascararCodigo põe o hífen de 4 em 4 durante a digitação', () => {
  assert.equal(mascararCodigo(''), '')
  assert.equal(mascararCodigo('k7q'), 'K7Q')
  assert.equal(mascararCodigo('k7qm4'), 'K7QM-4')
  assert.equal(mascararCodigo('k7qm4txd9hwb'), 'K7QM-4TXD-9HWB')
  assert.equal(mascararCodigo('K7QM-4TXD-9HWB-zz'), 'K7QM-4TXD-9HWB')
})

test('codigoCompleto e erroDoCodigo pedem os 12 caracteres', () => {
  assert.equal(codigoCompleto('K7QM-4TXD-9HWB'), true)
  assert.equal(codigoCompleto('K7QM-4TXD'), false)
  assert.equal(erroDoCodigo(''), 'Digite o código de recuperação.')
  assert.equal(erroDoCodigo('K7QM'), 'O código tem 12 letras e números.')
  assert.equal(erroDoCodigo('K7QM-4TXD-9HWB'), '')
})

test('mensagemDeGerarCodigo traduz o erro sem mostrar detalhe técnico', () => {
  assert.match(mensagemDeGerarCodigo({ message: 'Espere um minuto para gerar outro código.' }), /minuto/)
  assert.match(mensagemDeGerarCodigo(new Error('Failed to fetch')), /Sem conexão/)
  assert.match(mensagemDeGerarCodigo({ message: 'Entre na sua conta para gerar o código de recuperação.' }), /Entre na sua conta/)
  assert.match(mensagemDeGerarCodigo({ message: 'relation "x" does not exist' }), /Tente de novo/)
  assert.doesNotMatch(mensagemDeGerarCodigo({ message: 'relation "x" does not exist' }), /relation/)
})
