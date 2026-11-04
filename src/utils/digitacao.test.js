// Testes de src/utils/digitacao.js
// Como rodar: node --test src/utils/digitacao.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { PASSO_INICIAL, TEMPOS_DA_DIGITACAO, proximoPasso, textoDoPasso } from './digitacao.js'

const PALAVRAS = ['ab', 'c']

// Roda a digitação "vezes" passos a partir do começo.
function rodar(vezes) {
  let passo = PASSO_INICIAL
  for (let i = 0; i < vezes; i += 1) {
    passo = proximoPasso(passo, PALAVRAS).passo
  }
  return passo
}

test('escreve uma letra por vez', () => {
  assert.equal(textoDoPasso(rodar(1), PALAVRAS), 'a')
  assert.equal(textoDoPasso(rodar(2), PALAVRAS), 'ab')
})

test('com a palavra inteira, espera a pausa longa e começa a apagar', () => {
  const { passo, espera } = proximoPasso({ indice: 0, letras: 2, apagando: false }, PALAVRAS)
  assert.equal(passo.apagando, true)
  assert.equal(espera, TEMPOS_DA_DIGITACAO.pausaCheia)
})

test('depois de apagar tudo, vai para a próxima palavra e volta ao começo no fim', () => {
  assert.deepEqual(proximoPasso({ indice: 0, letras: 0, apagando: true }, PALAVRAS).passo, { indice: 1, letras: 0, apagando: false })
  assert.deepEqual(proximoPasso({ indice: 1, letras: 0, apagando: true }, PALAVRAS).passo, { indice: 0, letras: 0, apagando: false })
})

test('não corta letra acentuada', () => {
  assert.equal(textoDoPasso({ indice: 0, letras: 3, apagando: false }, ['imóveis']), 'imó')
})
