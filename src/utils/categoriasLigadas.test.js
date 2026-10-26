// Testes de src/utils/categoriasLigadas.js
// Como rodar: node --test src/utils/categoriasLigadas.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { categoriaLigada, filtrarLigadas } from './categoriasLigadas.js'

const LISTA = [{ id: 'todos' }, { id: 'produtos' }, { id: 'servicos' }, { id: 'vagas' }]

test('mostra só as ligadas, na ordem da equipe, com "Todos" na frente', () => {
  const ids = filtrarLigadas(LISTA, ['servicos', 'produtos']).map((item) => item.id)
  assert.deepEqual(ids, ['todos', 'servicos', 'produtos'])
})

test('mantém a categoria que o anúncio já usa, mesmo desligada', () => {
  const ids = filtrarLigadas(LISTA, ['produtos'], 'vagas').map((item) => item.id)
  assert.deepEqual(ids, ['todos', 'produtos', 'vagas'])
})

test('sem a lista do banco, mostra tudo como antes', () => {
  assert.equal(filtrarLigadas(LISTA, null), LISTA)
  assert.equal(categoriaLigada('vagas', null), true)
  assert.equal(categoriaLigada('vagas', ['produtos']), false)
})
