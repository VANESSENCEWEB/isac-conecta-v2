// Testes de src/utils/erroDoBanco.js
// Como rodar: node --test src/utils/erroDoBanco.test.js
// Os erros imitam o que o Supabase devolve em cada situação.

import assert from 'node:assert/strict'
import test from 'node:test'
import { EXPLICACOES, tipoDoErro } from './erroDoBanco.js'

test('reconhece cada tipo de problema', () => {
  assert.equal(tipoDoErro('O Supabase ainda não está configurado.'), 'configuracao')
  assert.equal(tipoDoErro({ message: 'Invalid API key' }), 'chave')
  assert.equal(tipoDoErro({ message: 'JWT expired', code: 'PGRST301' }), 'chave')
  assert.equal(tipoDoErro({ code: 'PGRST205', message: "Could not find the table 'public.anuncios' in the schema cache" }), 'tabelas')
  assert.equal(tipoDoErro({ code: '42P01', message: 'relation "public.anuncios" does not exist' }), 'tabelas')
  assert.equal(tipoDoErro({ code: 'PGRST200', message: "Could not find a relationship between 'anuncios' and 'anuncio_fotos'" }), 'desatualizado')
  assert.equal(tipoDoErro({ code: '42501', message: 'permission denied for table anuncios' }), 'permissao')
  assert.equal(tipoDoErro({ message: 'TypeError: Failed to fetch' }), 'rede')
  assert.equal(tipoDoErro({ message: 'Load failed' }), 'rede')
  assert.equal(tipoDoErro({ code: 'PGRST125', message: 'Invalid path specified in request URL' }), 'url')
  assert.equal(tipoDoErro({ message: 'algo estranho' }), 'desconhecido')
})

test('toda explicação tem título e o que fazer', () => {
  for (const [tipo, explicacao] of Object.entries(EXPLICACOES)) {
    assert.ok(explicacao.titulo && explicacao.texto, tipo)
  }
})
