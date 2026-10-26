// Testes de src/utils/contatoIsac.js
// Como rodar: node --test src/utils/contatoIsac.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { lerContatoDoIsac, linksDeRevisao, mensagemDeRevisao } from './contatoIsac.js'

test('lê o contato do ISAC e põe o 55 quando falta', () => {
  assert.deepEqual(lerContatoDoIsac({ VITE_ISAC_WHATSAPP: '(81) 9 9999-0000', VITE_ISAC_EMAIL: 'contato@isac.org' }), {
    whatsapp: '5581999990000',
    email: 'contato@isac.org',
  })
  assert.deepEqual(lerContatoDoIsac({}), { whatsapp: '', email: '' })
  assert.equal(lerContatoDoIsac({ VITE_ISAC_EMAIL: 'sem-arroba' }).email, '', 'e-mail inválido vira vazio')
})

test('a mensagem tem o título, o código e o tipo da decisão', () => {
  const texto = mensagemDeRevisao({ id: 'abcd1234-0000', titulo: 'Fogão', status: 'recusado' })
  assert.match(texto, /"Fogão"/)
  assert.match(texto, /ABCD1234/)
  assert.match(texto, /a recusa/)
})

test('links montados com encodeURIComponent, e vazios sem contato', () => {
  const anuncio = { id: 'abcd1234', titulo: 'Bolo & café', status: 'ajuste' }
  const links = linksDeRevisao(anuncio, { whatsapp: '5581999990000', email: 'contato@isac.org' })
  assert.ok(links.whatsapp.startsWith('https://wa.me/5581999990000?text='))
  assert.ok(!links.whatsapp.includes(' '), 'sem espaço cru no link')
  assert.ok(links.email.startsWith('mailto:contato@isac.org?subject='))
  assert.deepEqual(linksDeRevisao(anuncio, { whatsapp: '', email: '' }), { whatsapp: '', email: '' })
})
