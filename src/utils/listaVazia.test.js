import assert from 'node:assert/strict'
import test from 'node:test'
import { textoDaListaVazia } from './listaVazia.js'

test('com busca digitada, sugere tirar filtros e não convida a publicar', () => {
  const r = textoDaListaVazia({ busca: 'fogão', nomeCategoria: 'Produtos' })
  assert.equal(r.titulo, 'Nenhum anúncio encontrado')
  assert.equal(r.convidaPublicar, false)
  assert.equal(r.mostraLimpar, true)
})

test('busca só com espaços conta como sem busca', () => {
  const r = textoDaListaVazia({ busca: '   ', nomeCategoria: 'Imóveis' })
  assert.equal(r.convidaPublicar, true)
})

test('categoria vazia convida a ser a primeira pessoa a publicar', () => {
  const r = textoDaListaVazia({ nomeCategoria: 'Imóveis' })
  assert.equal(r.titulo, 'Ainda não tem anúncio em Imóveis')
  assert.equal(r.convidaPublicar, true)
  assert.equal(r.mostraLimpar, false)
})

test('categoria e bairro aparecem juntos no título e o Limpar filtros volta', () => {
  const r = textoDaListaVazia({ nomeCategoria: 'Vagas', bairro: ' Charneca ' })
  assert.equal(r.titulo, 'Ainda não tem anúncio em Vagas no bairro Charneca')
  assert.equal(r.mostraLimpar, true)
})

test('Todos, sem bairro e sem busca: título genérico', () => {
  assert.equal(textoDaListaVazia({ nomeCategoria: 'Todos' }).titulo, 'Ainda não tem anúncio aqui')
  assert.equal(textoDaListaVazia().titulo, 'Ainda não tem anúncio aqui')
})
