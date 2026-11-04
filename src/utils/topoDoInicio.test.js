// Testes de src/utils/topoDoInicio.js
// Como rodar: node --test src/utils/topoDoInicio.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { bairroLimpo, escolherAnunciosDoTopo, linkDaBuscaDoTopo, linkDaVitrine } from './topoDoInicio.js'

// Um anúncio de exemplo, com ou sem foto.
function anuncio(id, comFoto = true) {
  return { id, titulo: `Anúncio ${id}`, fotos: comFoto ? [`/fotos/${id}.jpg`] : [] }
}

test('destaques vêm antes dos recentes e ninguém repete', () => {
  const escolhidos = escolherAnunciosDoTopo([anuncio('a'), anuncio('b')], [anuncio('b'), anuncio('c'), anuncio('d'), anuncio('e')])
  assert.deepEqual(escolhidos.map((item) => item.id), ['a', 'b', 'c', 'd'])
})

test('quem tem foto passa na frente, sem bagunçar o resto da ordem', () => {
  const escolhidos = escolherAnunciosDoTopo([anuncio('a', false)], [anuncio('b'), anuncio('c', false), anuncio('d')])
  assert.deepEqual(escolhidos.map((item) => item.id), ['b', 'd', 'a', 'c'])
})

test('lista vazia ou com itens sem id não quebra', () => {
  assert.deepEqual(escolherAnunciosDoTopo(), [])
  assert.deepEqual(escolherAnunciosDoTopo([null, { titulo: 'sem id' }], []), [])
})

test('bairro limpo: sem espaços sobrando e com até 60 letras', () => {
  assert.equal(bairroLimpo('  Vila   Social '), 'Vila Social')
  assert.equal(bairroLimpo(null), '')
  assert.equal(bairroLimpo('x'.repeat(100)).length, 60)
})

test('link da busca do topo', () => {
  assert.equal(linkDaBuscaDoTopo(), '/vitrine')
  assert.equal(linkDaBuscaDoTopo({ texto: '  ', bairro: '' }), '/vitrine')
  assert.equal(linkDaBuscaDoTopo({ bairro: 'Gaibu' }), '/vitrine?bairro=Gaibu')
  assert.equal(linkDaBuscaDoTopo({ texto: 'fogão', bairro: 'Vila Social' }), '/vitrine?q=fog%C3%A3o&bairro=Vila+Social')
})

test('linkDaVitrine: sem filtro nenhum, abre a vitrine inteira', () => {
  assert.equal(linkDaVitrine(), '/vitrine')
  assert.equal(linkDaVitrine({ categoria: 'todos', ordem: 'recentes' }), '/vitrine')
})

test('linkDaVitrine: leva busca, categoria, bairro e ordem', () => {
  assert.equal(
    linkDaVitrine({ texto: 'fogão', categoria: 'produtos', bairro: ' Gaibu ', ordem: 'preco' }),
    '/vitrine?q=fog%C3%A3o&categoria=produtos&bairro=Gaibu&ordem=preco',
  )
})

test('linkDaVitrine: ignora categoria e ordem estranhas', () => {
  assert.equal(linkDaVitrine({ categoria: '<script>', ordem: 'hack' }), '/vitrine')
})
