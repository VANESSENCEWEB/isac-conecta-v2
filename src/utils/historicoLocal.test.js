// Testes de src/utils/historicoLocal.js
// Como rodar: node --test src/utils/historicoLocal.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { lerHistorico, limparHistorico, registrarNoHistorico } from './historicoLocal.js'

// Um localStorage de mentira, que vive só durante o teste.
function armazenamentoFalso() {
  const dados = new Map()
  return {
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
  }
}

test('guarda no topo, sem repetir e sem telefone', () => {
  const memoria = armazenamentoFalso()
  registrarNoHistorico('vistos', { id: 'a', titulo: 'Fogão', bairro: 'Gaibu', whatsapp: '5581999990000' }, memoria)
  registrarNoHistorico('vistos', { id: 'b', titulo: 'Bolo' }, memoria)
  registrarNoHistorico('vistos', { id: 'a', titulo: 'Fogão' }, memoria)
  const lista = lerHistorico('vistos', memoria)
  assert.deepEqual(lista.map((item) => item.id), ['a', 'b'])
  assert.ok(!JSON.stringify(lista).includes('5581'), 'o telefone não é guardado')
})

test('guarda no máximo 20 e limpa tudo', () => {
  const memoria = armazenamentoFalso()
  for (let i = 0; i < 25; i += 1) {
    registrarNoHistorico('contatos', { id: String(i), titulo: `Item ${i}` }, memoria)
  }
  assert.equal(lerHistorico('contatos', memoria).length, 20)
  limparHistorico(memoria)
  assert.deepEqual(lerHistorico('contatos', memoria), [])
})

test('não quebra sem armazenamento ou com dado estragado', () => {
  assert.deepEqual(lerHistorico('vistos', undefined), [])
  const memoria = armazenamentoFalso()
  memoria.setItem('isac:vistos', '{quebrado')
  assert.deepEqual(lerHistorico('vistos', memoria), [])
  assert.doesNotThrow(() => registrarNoHistorico('vistos', { id: 'x' }, { getItem: () => null, setItem: () => { throw new Error('cheio') } }))
})
