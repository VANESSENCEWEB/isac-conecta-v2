// Testes de src/utils/comercio.js
// Como rodar: node --test src/utils/comercio.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buscarPlano,
  emReais,
  erroDoPedidoDeSelo,
  linkDoInstagram,
  situacaoDoDestaque,
  textoDoComprovante,
  textoDosDias,
} from './comercio.js'

const AGORA = new Date('2026-10-27T12:00:00Z')

test('os planos têm os preços combinados (D22)', () => {
  assert.equal(buscarPlano('Semanal').valor, 15)
  assert.equal(buscarPlano('Mensal').valor, 30)
  assert.equal(buscarPlano('Anual'), null)
  assert.equal(emReais(30).replace(/\s/g, ' '), 'R$ 30,00')
})

test('situacaoDoDestaque segue o semáforo', () => {
  assert.equal(situacaoDoDestaque({ status: 'em_analise' }, AGORA).id, 'em_analise')
  assert.equal(situacaoDoDestaque({ status: 'removido' }, AGORA).id, 'recusado')
  assert.equal(situacaoDoDestaque({ status: 'removido', inicio: '2026-10-20T00:00:00Z' }, AGORA).id, 'removido')
  const ativo = situacaoDoDestaque({ status: 'ativo', inicio: '2026-10-26T00:00:00Z', fim: '2026-11-01T12:00:00Z' }, AGORA)
  assert.equal(ativo.id, 'ativo')
  assert.match(ativo.texto, /faltam 5 dias/)
  assert.equal(situacaoDoDestaque({ status: 'ativo', inicio: '2026-11-01T00:00:00Z', fim: '2026-11-08T00:00:00Z' }, AGORA).id, 'agendado')
  assert.equal(situacaoDoDestaque({ status: 'ativo', inicio: '2026-10-01T00:00:00Z', fim: '2026-10-08T00:00:00Z' }, AGORA).id, 'expirado')
  assert.equal(situacaoDoDestaque({ status: 'expirado' }, AGORA).id, 'expirado')
})

test('textoDosDias conta certo', () => {
  assert.equal(textoDosDias('2026-10-28T10:00:00Z', AGORA), 'falta 1 dia')
  assert.equal(textoDosDias('2026-10-27T10:00:00Z', AGORA), 'acaba hoje')
})

test('erroDoPedidoDeSelo pede nome, endereço e um @ válido', () => {
  assert.equal(erroDoPedidoDeSelo({ nome: 'A' }).campo, 'nome')
  assert.equal(erroDoPedidoDeSelo({ nome: 'Padaria', endereco: 'Rua' }).campo, 'endereco')
  assert.equal(erroDoPedidoDeSelo({ nome: 'Padaria', endereco: 'Rua A, 10', instagram: 'https://x.com' }).campo, 'instagram')
  assert.equal(erroDoPedidoDeSelo({ nome: 'Padaria', endereco: 'Rua A, 10', instagram: '@padaria.do.cabo' }), null)
})

test('linkDoInstagram só abre o Instagram', () => {
  assert.equal(linkDoInstagram('@padaria'), 'https://www.instagram.com/padaria/')
  assert.equal(linkDoInstagram('javascript:alert(1)'), '')
})

test('o comprovante deixa claro que é teste', () => {
  const texto = textoDoComprovante({ codigo: 'TESTE-AB12', plano: 'Mensal', valor: 30, titulo: 'Conserto', contratadoEm: AGORA })
  assert.ok(texto.includes('AMBIENTE DE TESTE'))
  assert.ok(texto.includes('Sem valor fiscal'))
  assert.ok(texto.includes('TESTE-AB12'))
})
