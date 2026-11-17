// Testes de src/utils/converterAnuncio.js
// Como rodar: node --test src/utils/converterAnuncio.test.js
// Os dados imitam o que o Supabase devolve, com nomes e telefones fictícios.

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  caminhoSeguroDaFoto,
  converterAnuncio,
  destaqueEstaValendo,
  horasDesde,
  limparTextoDaBusca,
  mesEAno,
  tirarAcentos,
} from './converterAnuncio.js'

const AGORA = new Date('2026-10-23T12:00:00Z')

const LINHA = {
  id: '10000000-0000-4000-a000-000000000001',
  titulo: 'Fogão 4 bocas seminovo',
  descricao: 'Retirar no local.',
  preco: '250.00',
  tipo_preco: 'valor',
  whatsapp: '5581999001001',
  bairro: 'Vila Social',
  cidade: 'Cabo de Santo Agostinho',
  detalhes: [{ rotulo: 'Condição', valor: 'Seminovo' }, { rotulo: 1, valor: 'quebrado' }],
  origem: 'importado',
  destaque_ate: '2026-10-25T12:00:00Z',
  criado_em: '2026-10-23T10:00:00Z',
  categorias: { slug: 'produtos' },
  perfis: { nome: 'Maria', verificado: false, criado_em: '2026-09-01T00:00:00Z' },
  anuncio_fotos: [
    { caminho: '/fotos/b.jpg', ordem: 1 },
    { caminho: '/fotos/a.jpg', ordem: 0 },
  ],
}

test('converte a linha do banco no formato das telas', () => {
  const anuncio = converterAnuncio(LINHA, AGORA)
  assert.equal(anuncio.preco, 250)
  assert.equal(anuncio.tipoPreco, 'valor')
  assert.equal(anuncio.categoria, 'produtos')
  assert.equal(anuncio.horasAtras, 2)
  assert.equal(anuncio.destaque, true)
  assert.equal(anuncio.nomeAnunciante, 'Maria')
  assert.equal(anuncio.distanciaKm, null)
  assert.deepEqual(anuncio.fotos, ['/fotos/a.jpg', '/fotos/b.jpg'])
  assert.deepEqual(anuncio.detalhes, [{ rotulo: 'Condição', valor: 'Seminovo' }], 'detalhe sem texto sai')
})

test('preço vazio vira "A combinar" (null) e comércio verificado ganha "desde"', () => {
  const anuncio = converterAnuncio(
    { ...LINHA, preco: null, tipo_preco: 'a_combinar', perfis: { nome: 'Loja', verificado: true, criado_em: '2026-09-10T12:00:00Z' } },
    AGORA,
  )
  assert.equal(anuncio.preco, null)
  assert.equal(anuncio.verificado, true)
  assert.equal(anuncio.desde, 'set/2026')
})

test('destaque vencido ou vazio não conta', () => {
  assert.equal(destaqueEstaValendo(null, AGORA), false)
  assert.equal(destaqueEstaValendo('2026-10-20T00:00:00Z', AGORA), false)
  assert.equal(destaqueEstaValendo('2026-10-24T00:00:00Z', AGORA), true)
})

test('data inválida não quebra a tela', () => {
  assert.equal(horasDesde('ontem', AGORA), 0)
  assert.equal(horasDesde('2026-10-24T00:00:00Z', AGORA), 0, 'data no futuro vira 0')
  assert.equal(mesEAno('nada'), '')
})

test('só aceita foto do próprio site ou https', () => {
  assert.equal(caminhoSeguroDaFoto('/fotos/fogao.jpg'), '/fotos/fogao.jpg')
  assert.equal(caminhoSeguroDaFoto('https://exemplo.com/a.jpg'), 'https://exemplo.com/a.jpg')
  assert.equal(caminhoSeguroDaFoto('javascript:alert(1)'), '')
  assert.equal(caminhoSeguroDaFoto('//site-estranho.com/a.jpg'), '')
  assert.equal(caminhoSeguroDaFoto('http://sem-cadeado.com/a.jpg'), '')
})

test('foto do Storage vira o endereço público', () => {
  const caminho = '00000000-0000-4000-a000-000000000002/aaaaaaaa-0000-4000-a000-000000000001.webp'
  const base = 'https://abcd.supabase.co/storage/v1/object/public/anuncios/'
  assert.equal(caminhoSeguroDaFoto(caminho, base), base + caminho)
  assert.equal(caminhoSeguroDaFoto(caminho), '', 'sem a base, não monta')
  assert.equal(caminhoSeguroDaFoto('../../segredo.webp', base), '')
})

test('busca sem os caracteres que mudam o filtro do Supabase', () => {
  assert.equal(limparTextoDaBusca('fogão'), 'fogão')
  assert.equal(limparTextoDaBusca('a,status.eq.pendente'), 'a status eq pendente')
  assert.equal(limparTextoDaBusca('100% (novo)'), '100 novo')
  assert.equal(limparTextoDaBusca('x'.repeat(80)).length, 60)
})

test('a busca ignora acento e maiúscula, igual à coluna busca_texto do banco', () => {
  assert.equal(tirarAcentos('Fogão'), 'fogao')
  assert.equal(tirarAcentos('PÃO Côncavo ÇÁ'), 'pao concavo ca')
  assert.equal(tirarAcentos('fogao'), 'fogao')
  assert.equal(tirarAcentos(null), '')
})
