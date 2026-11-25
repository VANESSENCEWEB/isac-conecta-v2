// Testes de src/utils/conversaWhatsApp.js
// Como rodar: node --test src/utils/conversaWhatsApp.test.js
// Nomes e telefones FICTÍCIOS, no formato real do .txt do iPhone e do Android.

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  filtrarPorAutor,
  listarAutores,
  nomeParaMostrar,
  pareceConversaDoWhatsApp,
  sugerirAutor,
  filtrarAutores,
} from './conversaWhatsApp.js'

const IPHONE = [
  '[21/10/2026, 14:23:59] Grupo do Bairro: ‎As mensagens temporárias foram ativadas.',
  '[21/10/2026, 14:23:59] Grupo do Bairro: ‎Você entrou usando o link do grupo',
  '‎[21/10/2026, 14:28:01] Fulano.: 🔥 PROMOÇÃO 🔥',
  '',
  'Bolo de pote 8 reais ‎<anexado: 0001-PHOTO.jpg>',
  '[21/10/2026, 14:33:48] ~ Vanessa: Vendo pipoqueira elétrica R$ 165',
  '[21/10/2026, 14:40:00] ~ Beltrana 🌸: bom dia',
  '[21/10/2026, 14:52:11] ~ Sicrano: ‎~ Sicrano entrou usando o link do grupo',
  '[21/10/2026, 15:00:00] ~ Vanessa: Faço unha em domicílio',
  'chama no 81 99999-0000',
].join('\n')

const ANDROID = [
  '20/10/2026 08:00 - As mensagens e as chamadas são protegidas com a criptografia de ponta a ponta.',
  '20/10/2026 08:14 - Jéssica: Vendo fogão 4 bocas 250',
  '20/10/2026 08:20 - +55 81 97777-0000: Faço frete',
  '20/10/2026 09:00 - Jéssica: fogão ainda disponível',
].join('\n')

test('reconhece o .txt do WhatsApp e não confunde com texto colado', () => {
  assert.equal(pareceConversaDoWhatsApp(IPHONE), true)
  assert.equal(pareceConversaDoWhatsApp(ANDROID), true)
  assert.equal(pareceConversaDoWhatsApp('Vendo fogão 4 bocas 250 zap 81 99900-1001'), false)
})

test('lista quem escreveu, de quem mais escreveu para quem menos, sem os avisos', () => {
  const autores = listarAutores(IPHONE)
  assert.deepEqual(
    autores.map((autor) => [autor.nomeParaMostrar, autor.mensagens]),
    [['Vanessa', 2], ['Beltrana 🌸', 1], ['Fulano.', 1]],
  )
  assert.ok(!autores.some((autor) => /Grupo do Bairro|Sicrano/.test(autor.nome)), 'avisos não são autores')
})

test('Android: o telefone aparece como nome de quem não está nos contatos', () => {
  const autores = listarAutores(ANDROID)
  assert.deepEqual(autores.map((autor) => autor.nome), ['Jéssica', '+55 81 97777-0000'])
})

test('filtra só as mensagens da pessoa escolhida, com as linhas de continuação', () => {
  const minhas = filtrarPorAutor(IPHONE, '~ Vanessa')
  assert.equal(
    minhas,
    '[21/10/2026, 14:33:48] ~ Vanessa: Vendo pipoqueira elétrica R$ 165\n' +
      '[21/10/2026, 15:00:00] ~ Vanessa: Faço unha em domicílio\nchama no 81 99999-0000',
  )
  assert.ok(!/Fulano|Beltrana|bolo/i.test(minhas), 'nada dos outros sai do aparelho')
})

test('mensagem de várias linhas fica inteira, e quem não existe devolve vazio', () => {
  assert.match(filtrarPorAutor(IPHONE, 'Fulano.'), /PROMOÇÃO[\s\S]*Bolo de pote/)
  assert.equal(filtrarPorAutor(IPHONE, 'Ninguém'), '')
})

test('nome bonito: sem o "~ " e sem caracteres invisíveis', () => {
  assert.equal(nomeParaMostrar('~ Marcone 🙏'), 'Marcone 🙏')
  assert.equal(nomeParaMostrar('⁨Ana⁩'), 'Ana')
})

test('sugere quem é você pelo número (Android) ou pelo nome da conta', () => {
  assert.equal(sugerirAutor(listarAutores(ANDROID), { nome: 'Fulana', telefone: '81977770000' }), '+55 81 97777-0000')
  assert.equal(sugerirAutor(listarAutores(IPHONE), { nome: 'vanessa', telefone: '81900000000' }), '~ Vanessa')
  assert.equal(sugerirAutor(listarAutores(ANDROID), { nome: 'Jessica' }), 'Jéssica', 'sem acento também acha')
})

test('não sugere quando não tem certeza', () => {
  assert.equal(sugerirAutor(listarAutores(IPHONE), { nome: 'Ninguém', telefone: '' }), '')
  assert.equal(sugerirAutor([{ nome: 'Ana' }, { nome: '~ Ana' }], { nome: 'Ana' }), '', 'duas Anas: deixa a pessoa escolher')
  assert.equal(sugerirAutor(listarAutores(IPHONE), {}), '')
})

test('mensagens só com foto ficam de fora (a IA lê texto)', () => {
  const N = '\u200e'
  const conversa = [
    `[22/10/2026, 17:40:03] ~\u202fLoja:`,
    `${N}[22/10/2026, 17:42:59] ~\u202fLoja: ${N}<anexado: 0001-PHOTO.jpg>`,
    `[22/10/2026, 17:43:20] ~\u202fLoja: Torta de frango R$ 19`,
  ].join('\n')
  assert.equal(filtrarPorAutor(conversa, '~\u202fLoja'), '[22/10/2026, 17:43:20] ~\u202fLoja: Torta de frango R$ 19')
  assert.equal(filtrarPorAutor(conversa.split('\n').slice(0, 2).join('\n'), '~\u202fLoja'), '')
})

test('entende as quebras de linha especiais do iPhone (U+2028)', () => {
  const conversa = '[22/10/2026, 17:43:20] Ana: Vendo bolo\u2028Chama no zap\n[22/10/2026, 17:44:00] Bia: oi'
  assert.equal(filtrarPorAutor(conversa, 'Ana'), '[22/10/2026, 17:43:20] Ana: Vendo bolo\nChama no zap')
})

test('sugere pelo primeiro nome quando só um autor tem esse primeiro nome', () => {
  const autores = [{ nome: '~ Vanessa Lima 🌸' }, { nome: 'Carlos' }]
  assert.equal(sugerirAutor(autores, { nome: 'Vanessa Rafaella' }), '~ Vanessa Lima 🌸')
  assert.equal(sugerirAutor([{ nome: 'Vanessa A' }, { nome: 'Vanessa B' }], { nome: 'Vanessa Rafaella' }), '', 'duas Vanessas: não adivinha')
})

test('busca de autor por letra, apelido ou pedaço do número', () => {
  const autores = [{ nome: '~ Jéssica 🌸' }, { nome: 'Carlos Tintas' }, { nome: '+55 81 97777-0000' }]
  assert.equal(filtrarAutores(autores, '').length, 3, 'busca vazia mostra todos')
  assert.deepEqual(filtrarAutores(autores, 'jess').map((a) => a.nome), ['~ Jéssica 🌸'])
  assert.deepEqual(filtrarAutores(autores, 'TINT').map((a) => a.nome), ['Carlos Tintas'])
  assert.deepEqual(filtrarAutores(autores, '7777').map((a) => a.nome), ['+55 81 97777-0000'])
  assert.equal(filtrarAutores(autores, 'zzz').length, 0)
})
