// Testes de src/utils/acessibilidade.js
// Como rodar: node --test src/utils/acessibilidade.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { PREFERENCIAS_PADRAO, menosAnimacaoLigada, preferenciasLimpas } from './acessibilidade.js'

test('sem nada salvo, tudo começa desligado', () => {
  assert.deepEqual(preferenciasLimpas(null), PREFERENCIAS_PADRAO)
  assert.deepEqual(preferenciasLimpas('qualquer coisa'), PREFERENCIAS_PADRAO)
})

test('só aceita true de verdade (texto "true" não liga a opção)', () => {
  assert.deepEqual(preferenciasLimpas({ textoMaior: true, altoContraste: 'true', menosAnimacao: 1 }), {
    textoMaior: true,
    altoContraste: false,
    menosAnimacao: false,
  })
})

test('ignora opções que não existem', () => {
  const limpas = preferenciasLimpas({ menosAnimacao: true, invadir: true })
  assert.equal('invadir' in limpas, false)
  assert.equal(limpas.menosAnimacao, true)
})

test('fora do navegador, "menos animação" é false', () => {
  assert.equal(menosAnimacaoLigada(), false)
})
