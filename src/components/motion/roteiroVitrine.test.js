// Testes de src/components/motion/roteiroVitrine.js
// Como rodar: node --test src/components/motion/roteiroVitrine.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { ESTADO_INICIAL, EXEMPLOS_DA_VITRINE, proximoMomento, trechosComDestaque } from './roteiroVitrine.js'

test('digita a mensagem e depois passa por lendo, card e vitrine', () => {
  let estado = ESTADO_INICIAL
  const fases = new Set()

  for (let i = 0; i < 200 && !(estado.exemplo === 1); i += 1) {
    fases.add(estado.fase)
    estado = proximoMomento(estado).estado
  }

  assert.deepEqual([...fases], ['digitando', 'lendo', 'card', 'vitrine'])
  assert.deepEqual(estado, { exemplo: 1, fase: 'digitando', letras: 0 })
})

test('depois do último exemplo volta para o primeiro', () => {
  const ultimo = EXEMPLOS_DA_VITRINE.length - 1
  const { estado } = proximoMomento({ exemplo: ultimo, fase: 'vitrine', letras: 999 })
  assert.equal(estado.exemplo, 0)
})

test('marca os destaques na ordem em que aparecem no texto', () => {
  const trechos = trechosComDestaque('vendo Fogão por 250 na vila', ['250', 'fogão'])
  assert.deepEqual(trechos, [
    { texto: 'vendo ', marcado: false },
    { texto: 'Fogão', marcado: true },
    { texto: ' por ', marcado: false },
    { texto: '250', marcado: true },
    { texto: ' na vila', marcado: false },
  ])
})

test('sem destaque, devolve o texto inteiro', () => {
  assert.deepEqual(trechosComDestaque('bom dia', []), [{ texto: 'bom dia', marcado: false }])
})

test('todos os exemplos têm os destaques dentro do texto', () => {
  for (const exemplo of EXEMPLOS_DA_VITRINE) {
    const marcados = trechosComDestaque(exemplo.texto, exemplo.destaques).filter((t) => t.marcado)
    assert.equal(marcados.length, exemplo.destaques.length, exemplo.titulo)
  }
})
