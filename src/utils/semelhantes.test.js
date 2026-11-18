// Testes de src/utils/semelhantes.js
// Como rodar: node --test src/utils/semelhantes.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { ordenarSemelhantes } from './semelhantes.js'

test('o mesmo bairro vai na frente e a ordem de cada grupo se mantém', () => {
  const lista = [
    { id: 1, bairro: 'Gaibu' },
    { id: 2, bairro: 'Centro' },
    { id: 3, bairro: 'Gaibu' },
    { id: 4, bairro: 'Suape' },
  ]
  assert.deepEqual(ordenarSemelhantes(lista, 'Centro').map((i) => i.id), [2, 1, 3, 4])
  assert.deepEqual(ordenarSemelhantes(lista, 'Gaibu').map((i) => i.id), [1, 3, 2, 4])
})

test('não altera a lista original e aceita lista vazia', () => {
  const lista = [{ id: 1, bairro: 'A' }, { id: 2, bairro: 'B' }]
  ordenarSemelhantes(lista, 'B')
  assert.deepEqual(lista.map((i) => i.id), [1, 2])
  assert.deepEqual(ordenarSemelhantes([], 'A'), [])
})
