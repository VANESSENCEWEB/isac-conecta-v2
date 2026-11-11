// Testes da linha do tempo do motion "Confirmar o WhatsApp" (lógica pura, sem navegador).
// Como rodar, na pasta do projeto:
//   node --test src/components/motion/fluxoConfirmacao/linhaDoTempo.test.js

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CICLO,
  DURACAO,
  FORMATO_LARGO,
  FORMATO_RETRATO,
  alturaDoCaminho,
  geradorComSemente,
  posicaoDaCamera,
  posicaoDoEnvelope,
  pop,
  progresso,
  tempoDoCiclo,
} from './linhaDoTempo.js'

const FORMATOS = [FORMATO_RETRATO, FORMATO_LARGO]

test('a câmera começa parada, nunca volta e termina na distância certa (nos dois formatos)', () => {
  for (const formato of FORMATOS) {
    assert.equal(posicaoDaCamera(0, formato), 0)
    assert.equal(posicaoDaCamera(3, formato), 0)

    let anterior = 0
    for (let t = 0; t <= DURACAO; t += 0.05) {
      const agora = posicaoDaCamera(t, formato)
      assert.ok(agora >= anterior - 1e-9, `a câmera voltou em t=${t} (${formato.nome})`)
      anterior = agora
    }

    assert.ok(Math.abs(posicaoDaCamera(7.1, formato) - formato.distancia) < 1e-6)
    assert.equal(posicaoDaCamera(DURACAO, formato), formato.distancia)
  }
})

test('o mesmo segundo sempre dá a mesma posição (função pura)', () => {
  assert.deepEqual(posicaoDoEnvelope(5.25, FORMATO_LARGO), posicaoDoEnvelope(5.25, FORMATO_LARGO))
  assert.equal(alturaDoCaminho(1234, FORMATO_RETRATO), alturaDoCaminho(1234, FORMATO_RETRATO))
})

test('o envelope começa no centro do palco e termina em cima do cartão do Instituto', () => {
  for (const formato of FORMATOS) {
    assert.equal(posicaoDoEnvelope(0, formato).x, formato.centroX)

    const fim = posicaoDoEnvelope(7.4, formato)
    assert.ok(Math.abs(fim.x - formato.centroX) < 1)
    assert.ok(fim.y < 300, 'o envelope deve ficar acima do cartão')
    assert.ok(Math.abs(fim.mundoX - formato.destino) < 1)
  }
})

test('as estações do caminho ficam antes do destino', () => {
  for (const formato of FORMATOS) {
    assert.equal(formato.estacoes.length, 3)
    assert.ok(formato.estacoes.every((x) => x < formato.destino && x > formato.inicioDoCaminho))
  }
})

test('o tempo do ciclo recomeça e segura a cena final', () => {
  assert.equal(tempoDoCiclo(0), 0)
  assert.ok(tempoDoCiclo(12) < DURACAO)
  assert.ok(tempoDoCiclo(12) > DURACAO - 0.01)
  assert.ok(Math.abs(tempoDoCiclo(CICLO + 2) - 2) < 1e-9)
})

test('progresso fica preso entre 0 e 1', () => {
  assert.equal(progresso(0, 1, 2), 0)
  assert.equal(progresso(1.5, 1, 2), 0.5)
  assert.equal(progresso(9, 1, 2), 1)
  assert.ok(Math.abs(pop(1) - 1) < 1e-9)
})

test('a semente repete a mesma sequência (o cenário não muda de quadro para quadro)', () => {
  const a = geradorComSemente(11)
  const b = geradorComSemente(11)
  for (let i = 0; i < 5; i++) {
    assert.equal(a(), b())
  }
  assert.notEqual(geradorComSemente(11)(), geradorComSemente(12)())
})
