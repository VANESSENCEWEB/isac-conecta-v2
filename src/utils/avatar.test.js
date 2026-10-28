// Testes de src/utils/avatar.js
// Como rodar: node --test src/utils/avatar.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { urlDoAvatar } from './avatar.js'

const BASE = 'https://x.supabase.co/storage/v1/object/public/avatares/'
const CAMINHO = '00000000-0000-4000-a000-000000000002/aaaaaaaa-0000-4000-a000-000000000001.webp'

test('urlDoAvatar monta o endereço só para caminhos do próprio Storage', () => {
  assert.equal(urlDoAvatar(CAMINHO, BASE), `${BASE}${CAMINHO}`)
  assert.equal(urlDoAvatar('https://site-falso.com/a.webp', BASE), '')
  assert.equal(urlDoAvatar('../../x.webp', BASE), '')
  assert.equal(urlDoAvatar(null, BASE), '')
  assert.equal(urlDoAvatar(CAMINHO, ''), '')
})
