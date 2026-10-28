// Testes de src/utils/convites.js
// Como rodar: node --test src/utils/convites.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  agruparFila,
  dividirConversa,
  juntarItens,
  linhaDoConvite,
  linkDoConvite,
  linkParaCompartilhar,
  linkWhatsAppDoConvite,
  linkWhatsAppParaCompartilhar,
  mensagemDeCompartilhar,
  mensagemDoConvite,
  telaDoConvite,
  telefoneDoItem,
  textoDoPrazo,
} from './convites.js'

const CODIGO = 'a'.repeat(32)

test('dividirConversa corta em partes sem quebrar linha e avisa o que ficou de fora', () => {
  const linha = 'x'.repeat(40)
  const texto = Array(10).fill(linha).join('\n') // 10 linhas de 40 = 409 letras
  const { partes, cortado } = dividirConversa(texto, 100, 3)
  assert.equal(partes.length, 3)
  assert.ok(partes.every((parte) => parte.length <= 100))
  assert.equal(cortado, true)
  assert.deepEqual(dividirConversa('oi', 100).partes, [])
})

test('telefoneDoItem tira o 55 e recusa número curto', () => {
  assert.equal(telefoneDoItem({ whatsapp: '5581999001001' }), '81999001001')
  assert.equal(telefoneDoItem({ telefone_do_autor: '+55 81 99900-1001' }), '81999001001')
  assert.equal(telefoneDoItem({ whatsapp: '1234' }), '')
})

test('juntarItens não repete o mesmo anúncio da mesma pessoa entre as partes', () => {
  const item = { titulo: 'Fogão', whatsapp: '81999001001' }
  const itens = juntarItens([{ itens: [item] }, { itens: [{ ...item, titulo: 'fogão ' }, { titulo: 'Bolo', whatsapp: '81999001001' }] }])
  assert.deepEqual(itens.map((i) => i.titulo), ['Fogão', 'Bolo'])
})

test('linhaDoConvite precisa de categoria e acerta o preço', () => {
  const ids = new Map([['produtos', 1]])
  assert.equal(linhaDoConvite({ titulo: 'Fogão', categoria: null }, 'Grupo', ids), null)
  const linha = linhaDoConvite({ titulo: 'Fogão', categoria: 'produtos', preco: 250, tipo_preco: 'a_combinar', whatsapp: '81999001001' }, 'Grupo', ids)
  assert.equal(linha.categoria_id, 1)
  assert.equal(linha.preco, null)
  assert.equal(linha.telefone, '81999001001')
})

test('agruparFila junta por telefone e põe primeiro quem dá para convidar', () => {
  const fila = agruparFila([
    { id: '1', telefone: '81999001001', status: 'convidado', codigo: CODIGO, nome_no_grupo: 'Maria' },
    { id: '2', telefone: '81999001002', status: 'rascunho', nome_no_grupo: 'João' },
    { id: '3', telefone: '81999001001', status: 'convidado', codigo: CODIGO },
    { id: '4', telefone: null, status: 'rascunho' },
  ])
  assert.equal(fila.length, 3)
  assert.equal(fila[0].status, 'rascunho')
  assert.equal(fila.find((g) => g.telefone === '81999001001').itens.length, 2)
})

test('textoDoPrazo conta os dias', () => {
  const agora = new Date('2026-10-27T12:00:00Z')
  assert.equal(textoDoPrazo('2026-11-03T12:00:00Z', agora), 'vence em 7 dias')
  assert.equal(textoDoPrazo('2026-10-28T10:00:00Z', agora), 'vence amanhã')
  assert.equal(textoDoPrazo('2026-10-27T10:00:00Z', agora), 'vence hoje')
})

test('o link e a mensagem do convite saem certos e com a saída SAIR', () => {
  const link = linkDoConvite('https://isac.app/', CODIGO)
  assert.equal(link, `https://isac.app/convite/${CODIGO}`)
  assert.equal(linkDoConvite('https://isac.app', 'abc'), '')
  const texto = mensagemDoConvite({ nome: '~ Maria Souza', quantidade: 2, link })
  assert.ok(texto.startsWith('Olá, Maria!'))
  assert.ok(texto.includes('os seus 2 anúncios'))
  assert.ok(texto.includes('SAIR'))
  assert.ok(mensagemDoConvite({ nome: '+55 81 9999', quantidade: 1, link }).startsWith('Olá! Aqui'))
  assert.ok(linkWhatsAppDoConvite('81999001001', texto).startsWith('https://wa.me/5581999001001?text=Ol%C3%A1'))
})

test('a mensagem do convite leva o título do anúncio', () => {
  const link = linkDoConvite('https://isac.app', CODIGO)
  const um = mensagemDoConvite({ nome: 'Maria', quantidade: 1, titulo: 'Pipoqueira elétrica', link })
  assert.ok(um.includes('o seu anúncio "Pipoqueira elétrica"'))
  const dois = mensagemDoConvite({ nome: 'Maria', quantidade: 3, titulo: 'Pipoqueira elétrica', link })
  assert.ok(dois.includes('os seus 3 anúncios ("Pipoqueira elétrica" e mais 2)'))
  const longo = mensagemDoConvite({ nome: 'Maria', quantidade: 1, titulo: 'x'.repeat(90), link })
  assert.ok(longo.includes(`"${'x'.repeat(49)}…"`))
})

test('compartilhar no grupo: mensagem e link do WhatsApp', () => {
  const texto = mensagemDeCompartilhar({ titulo: 'Fogão 4 bocas', link: 'https://isac.app/anuncio/1' })
  assert.ok(texto.includes('"Fogão 4 bocas"'))
  assert.ok(texto.endsWith('https://isac.app/anuncio/1'))
  assert.ok(mensagemDeCompartilhar({ titulo: 'Fogão', quantidade: 3, link: 'x' }).includes('"Fogão" e mais 2'))
  assert.equal(linkWhatsAppParaCompartilhar('a b'), 'https://wa.me/?text=a%20b')
})

test('qual tela do convite mostrar', () => {
  assert.equal(telaDoConvite(null), 'nao_vale')
  assert.equal(telaDoConvite({ situacao: 'aberto', e_seu: true }), 'aberto')
  assert.equal(telaDoConvite({ situacao: 'aceito', e_seu: true }), 'dono')
  assert.equal(telaDoConvite({ situacao: 'aceito', e_seu: false }), 'visitante')
})

test('link para compartilhar: o do anúncio quando é um só e já está no ar', () => {
  const id = '00000000-0000-4000-a000-000000000009'
  assert.equal(linkParaCompartilhar('https://isac.app/', CODIGO, [{ situacao: 'publicado', anuncio_id: id }]), `https://isac.app/anuncio/${id}`)
  assert.equal(linkParaCompartilhar('https://isac.app', CODIGO, [{ situacao: 'em_revisao', anuncio_id: id }]), `https://isac.app/convite/${CODIGO}`)
  assert.equal(
    linkParaCompartilhar('https://isac.app', CODIGO, [{ situacao: 'publicado', anuncio_id: id }, { situacao: 'publicado', anuncio_id: id }]),
    `https://isac.app/convite/${CODIGO}`,
  )
  assert.equal(linkParaCompartilhar('https://isac.app', CODIGO, [{ situacao: 'publicado', anuncio_id: 'javascript:x' }]), `https://isac.app/convite/${CODIGO}`)
})
