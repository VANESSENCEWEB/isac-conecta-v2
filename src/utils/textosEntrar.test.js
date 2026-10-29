import { test } from 'node:test'
import assert from 'node:assert/strict'
import { textosDoEntrar } from './textosEntrar.js'

test('quem abriu o Entrar direto vê o título padrão', () => {
  assert.equal(textosDoEntrar('/').destaque, 'economia organizada')
  assert.equal(textosDoEntrar(null).olho, 'BEM-VINDO DE VOLTA')
})

test('quem veio de um convite vê o título do anúncio do grupo', () => {
  const textos = textosDoEntrar('/convite/abc123')
  assert.equal(textos.destaque, 'trouxemos do grupo')
  assert.equal('comeca' in textos, false)
})

test('quem quer publicar ou tem comércio vê o título certo', () => {
  assert.equal(textosDoEntrar('/publicar').destaque, 'publicar seu anúncio')
  assert.equal(textosDoEntrar('/negocio/destaque').destaque, 'comércio aparecer')
})
