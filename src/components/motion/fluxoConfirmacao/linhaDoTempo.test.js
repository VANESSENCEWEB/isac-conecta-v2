// Testes da linha do tempo do motion "Confirmar o WhatsApp" (lógica pura, sem navegador).
// Como rodar, na pasta do projeto:
//   node --test src/components/motion/fluxoConfirmacao/linhaDoTempo.test.js

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CICLO,
  DISTANCIA_CAMERA,
  DURACAO,
  alturaDoCaminho,
  geradorComSemente,
  posicaoDaCamera,
  posicaoDoEnvelope,
  pop,
  progresso,
  tempoDoCiclo,
} from './linhaDoTempo.js'

test('a câmera começa parada, nunca volta e termina na distância certa', () => {
  assert.equal(posicaoDaCamera(0), 0)
  assert.equal(posicaoDaCamera(3), 0)

  let anterior = 0
  for (let t = 0; t <= 10; t += 0.05) {
    const agora = posicaoDaCamera(t)
    assert.ok(agora >= anterior - 1e-9, `a câmera voltou em t=${t}`)
    anterior = agora
  }

  assert.ok(Math.abs(posicaoDaCamera(7.1) - DISTANCIA_CAMERA) < 1e-6)
  assert.equal(posicaoDaCamera(9.9), DISTANCIA_CAMERA)
})

test('o mesmo segundo sempre dá a mesma posição (função pura)', () => {
  assert.deepEqual(posicaoDoEnvelope(5.25), posicaoDoEnvelope(5.25))
  assert.equal(alturaDoCaminho(1234), alturaDoCaminho(1234))
})

test('o envelope começa em cima do celular e termina em cima da equipe', () => {
  const inicio = posicaoDoEnvelope(0)
  assert.equal(inicio.x, 450)

  const fim = posicaoDoEnvelope(7.4)
  assert.ok(Math.abs(fim.x - 450) < 1)
  assert.ok(fim.y < 300, 'o envelope deve ficar acima das cabeças')
})

test('o tempo do ciclo recomeça e segura a cena final', () => {
  assert.equal(tempoDoCiclo(0), 0)
  assert.ok(tempoDoCiclo(10.7) < DURACAO)
  assert.ok(tempoDoCiclo(10.7) > 9.99)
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
