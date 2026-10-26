// Testes de limparUrlDoSupabase (src/lib/supabase.js)
// Como rodar: node --test src/lib/supabase.test.js

import assert from 'node:assert/strict'
import test from 'node:test'
import { limparUrlDoSupabase } from './supabase.js'

test('tira /rest/v1 e barras a mais da URL (evita o erro PGRST125)', () => {
  const certa = 'https://abcd.supabase.co'
  assert.equal(limparUrlDoSupabase(certa), certa)
  assert.equal(limparUrlDoSupabase('https://abcd.supabase.co/'), certa)
  assert.equal(limparUrlDoSupabase('https://abcd.supabase.co/rest/v1/'), certa)
  assert.equal(limparUrlDoSupabase(' https://abcd.supabase.co/rest/v1 '), certa)
  assert.equal(limparUrlDoSupabase('https://abcd.supabase.co/auth/v1'), certa)
})
