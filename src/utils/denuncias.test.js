// Testes de src/utils/denuncias.js
// Como rodar: node --test src/utils/denuncias.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { agruparDenuncias, erroDaDenuncia } from './denuncias.js'

test('denúncia precisa de motivo da lista, e "Outro" precisa de detalhe', () => {
  assert.equal(erroDaDenuncia({ motivo: 'Golpe ou fraude' }), '')
  assert.match(erroDaDenuncia({ motivo: '' }), /motivo/)
  assert.match(erroDaDenuncia({ motivo: 'Outro motivo', detalhe: '  ' }), /Conte/)
  assert.match(erroDaDenuncia({ motivo: 'Item proibido', detalhe: 'x'.repeat(501) }), /500/)
})

test('agrupa por anúncio, separa contas de visitantes e ordena pelos mais denunciados', () => {
  const grupos = agruparDenuncias([
    { anuncio_id: 'a', perfil_id: 'p1', motivo: 'Golpe ou fraude', criado_em: '2026-10-26T10:00:00Z' },
    { anuncio_id: 'b', perfil_id: null, motivo: 'Item proibido', detalhe: 'arma', criado_em: '2026-10-26T11:00:00Z' },
    { anuncio_id: 'a', perfil_id: 'p2', motivo: 'Golpe ou fraude', criado_em: '2026-10-26T12:00:00Z' },
    { anuncio_id: 'a', perfil_id: null, motivo: 'Informação falsa ou enganosa', criado_em: '2026-10-26T09:00:00Z' },
  ])
  assert.deepEqual(grupos.map((grupo) => grupo.anuncioId), ['a', 'b'])
  assert.equal(grupos[0].total, 3)
  assert.equal(grupos[0].contas, 2)
  assert.equal(grupos[0].visitantes, 1)
  assert.deepEqual(grupos[0].motivos[0], { motivo: 'Golpe ou fraude', vezes: 2 })
  assert.equal(grupos[0].ultima, '2026-10-26T12:00:00Z')
  assert.deepEqual(grupos[1].detalhes, ['arma'])
})
