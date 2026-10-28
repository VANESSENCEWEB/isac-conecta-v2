// Testes de src/utils/destinoSeguro.js
// Como rodar: node --test src/utils/destinoSeguro.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { destinoSeguro, linkComVolta } from './destinoSeguro.js'

test('aceita só caminhos do próprio site', () => {
  assert.equal(destinoSeguro('/convite/abc123'), '/convite/abc123')
  assert.equal(destinoSeguro('https://site-falso.com'), '/')
  assert.equal(destinoSeguro('//site-falso.com'), '/')
  assert.equal(destinoSeguro('/\\site-falso.com'), '/')
  assert.equal(destinoSeguro('/x"><script>'), '/')
  assert.equal(destinoSeguro(null), '/')
})

test('linkComVolta leva o caminho junto', () => {
  assert.equal(linkComVolta('/entrar', '/convite/abc'), '/entrar?voltar=%2Fconvite%2Fabc')
  assert.equal(linkComVolta('/cadastro', 'https://x.com'), '/cadastro')
})
