// Testes de src/utils/meusAnuncios.js
// Como rodar: node --test src/utils/meusAnuncios.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  acoesDoStatus,
  contarPorStatus,
  errosDaEdicao,
  formularioDoAnuncio,
  mudancasDaEdicao,
  ordenarMeusAnuncios,
} from './meusAnuncios.js'

test('recusado e encerrado não editam: publica de novo', () => {
  assert.equal(acoesDoStatus('ajuste').editar, true)
  assert.equal(acoesDoStatus('ativo').encerrar, true)
  assert.equal(acoesDoStatus('recusado').editar, false)
  assert.equal(acoesDoStatus('recusado').publicarDeNovo, true)
  assert.equal(acoesDoStatus('encerrado').encerrar, false)
})

test('conta por status e põe o ajuste primeiro', () => {
  const lista = [
    { id: 'a', status: 'ativo', atualizadoEm: '2026-10-25' },
    { id: 'b', status: 'ajuste', atualizadoEm: '2026-10-20' },
    { id: 'c', status: 'ativo', atualizadoEm: '2026-10-26' },
  ]
  assert.deepEqual(contarPorStatus(lista), { todos: 3, ajuste: 1, pendente: 0, ativo: 2, recusado: 0, encerrado: 0 })
  assert.deepEqual(ordenarMeusAnuncios(lista).map((anuncio) => anuncio.id), ['b', 'c', 'a'])
})

test('formulário volta o preço como estava (grátis, a combinar, valor)', () => {
  assert.equal(formularioDoAnuncio({ preco: 250, tipoPreco: 'valor' }).precoTexto, '250')
  assert.equal(formularioDoAnuncio({ preco: 0, tipoPreco: 'gratis' }).precoTexto, '0')
  assert.equal(formularioDoAnuncio({ preco: null, tipoPreco: 'a_combinar' }).precoTexto, '')
  assert.equal(formularioDoAnuncio({ preco: 8.5, tipoPreco: 'valor' }).precoTexto, '8,5')
})

test('edição confere título, categoria e bairro', () => {
  const erros = errosDaEdicao({ titulo: 'Oi', categoria: '', precoTexto: '', tipoPreco: 'a_combinar', descricao: '', bairro: '' })
  assert.deepEqual(erros.map((erro) => erro.campo), ['titulo', 'categoria', 'bairro'])
})

test('a edição não manda WhatsApp, status nem campos da moderação', () => {
  const mudancas = mudancasDaEdicao(
    { titulo: ' Fogão ', categoria: 'produtos', precoTexto: '250', tipoPreco: 'valor', descricao: '', bairro: 'Gaibu' },
    1,
  )
  assert.deepEqual(Object.keys(mudancas).sort(), ['bairro', 'categoria_id', 'descricao', 'preco', 'tipo_preco', 'titulo'])
  assert.equal(mudancas.titulo, 'Fogão')
  assert.equal(mudancas.preco, 250)
})
