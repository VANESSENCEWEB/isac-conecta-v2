// Testes das partes puras de src/utils/otimizarFoto.js
// (a otimização em si usa o canvas do navegador e é testada no navegador)
// Como rodar: node --test src/utils/otimizarFoto.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { erroDoArquivoDeFoto, medidasReduzidas, recorteQuadrado, textoDoTamanho } from './otimizarFoto.js'

test('diminui para 1280 no lado maior, mantendo a proporção', () => {
  assert.deepEqual(medidasReduzidas(4000, 3000), { largura: 1280, altura: 960 })
  assert.deepEqual(medidasReduzidas(3024, 4032), { largura: 960, altura: 1280 })
  assert.deepEqual(medidasReduzidas(800, 600), { largura: 800, altura: 600 }, 'foto pequena não aumenta')
})

test('só aceita imagem de até 15 MB', () => {
  assert.equal(erroDoArquivoDeFoto({ type: 'image/jpeg', size: 3_000_000 }), '')
  assert.match(erroDoArquivoDeFoto({ type: 'application/pdf', size: 1000 }), /não é uma foto/)
  assert.match(erroDoArquivoDeFoto({ type: 'image/png', size: 20 * 1024 * 1024 }), /grande demais/)
  assert.match(erroDoArquivoDeFoto(null), /Escolha/)
})

test('tamanho escrito para gente', () => {
  assert.equal(textoDoTamanho(3.2 * 1024 * 1024), '3,2 MB')
  assert.equal(textoDoTamanho(180 * 1024), '180 KB')
})

test('recorteQuadrado pega o meio da foto', () => {
  assert.deepEqual(recorteQuadrado(4000, 3000), { x: 500, y: 0, lado: 3000 })
  assert.deepEqual(recorteQuadrado(1080, 1920), { x: 0, y: 420, lado: 1080 })
})
