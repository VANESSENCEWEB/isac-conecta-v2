// Testes de src/utils/autorLembrado.js
// Como rodar: node --test src/utils/autorLembrado.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { acharAutorLembrado, esquecerAutor, lembrarAutor, lerAutorLembrado } from './autorLembrado.js'

// Um localStorage de mentira, que vive só durante o teste.
function armazenamentoFalso() {
  const dados = new Map()
  return {
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
  }
}

test('guarda por conta: outra conta no mesmo aparelho não herda', () => {
  const memoria = armazenamentoFalso()
  lembrarAutor('conta-1', 'Vanessa 🌸', memoria)
  assert.equal(lerAutorLembrado('conta-1', memoria), 'Vanessa 🌸')
  assert.equal(lerAutorLembrado('conta-2', memoria), '')
})

test('esquecer apaga só a da conta', () => {
  const memoria = armazenamentoFalso()
  lembrarAutor('a', 'Ana', memoria)
  lembrarAutor('b', 'Bia', memoria)
  esquecerAutor('a', memoria)
  assert.equal(lerAutorLembrado('a', memoria), '')
  assert.equal(lerAutorLembrado('b', memoria), 'Bia')
})

test('sem id da conta ou sem armazenamento, não quebra', () => {
  lembrarAutor('', 'Ana', armazenamentoFalso())
  assert.equal(lerAutorLembrado('', armazenamentoFalso()), '')
  assert.equal(lerAutorLembrado('a', undefined), '')
  lembrarAutor('a', 'Ana', undefined)
  esquecerAutor('a', undefined)
})

test('armazenamento que lança erro não derruba o app', () => {
  const quebrado = {
    getItem: () => { throw new Error('bloqueado') },
    setItem: () => { throw new Error('bloqueado') },
    removeItem: () => { throw new Error('bloqueado') },
  }
  lembrarAutor('a', 'Ana', quebrado)
  assert.equal(lerAutorLembrado('a', quebrado), '')
  esquecerAutor('a', quebrado)
})

test('acha o autor idêntico', () => {
  const autores = [{ nome: 'Ana' }, { nome: 'Vanessa 🌸' }]
  assert.equal(acharAutorLembrado(autores, 'Vanessa 🌸'), 'Vanessa 🌸')
})

test('acha pelo nome sem emoji só quando é um autor só', () => {
  assert.equal(acharAutorLembrado([{ nome: 'Vanessa' }, { nome: 'Ana' }], 'Vanessa 🌸'), 'Vanessa')
  assert.equal(acharAutorLembrado([{ nome: 'Vanessa' }, { nome: 'Vanessa ✨' }], 'Vanessa 🌸'), '')
})

test('não acha quando a pessoa não está no arquivo', () => {
  assert.equal(acharAutorLembrado([{ nome: 'Ana' }], 'Vanessa 🌸'), '')
  assert.equal(acharAutorLembrado([{ nome: 'Ana' }], ''), '')
  assert.equal(acharAutorLembrado(null, 'Ana'), '')
})
