// =============================================================================
// TESTES DA RECUPERAÇÃO DE SENHA (sem rede e sem banco: um "banco falso" responde)
//
// Como rodar (na pasta do projeto):
//   node --test --experimental-strip-types "supabase/functions/recuperar-senha/testes/*.test.ts"
//   ou, com Deno:  deno test supabase/functions/recuperar-senha/testes/
// =============================================================================

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { limparCodigo, limparTelefone, senhaValida } from '../regras.ts'
import { recuperarSenha, type Banco } from '../processar.ts'

// Banco falso que anota o que foi chamado.
function bancoFalso(opcoes: { perfilId?: string | null; bloqueada?: boolean; trocar?: boolean; renovar?: string | null } = {}) {
  const chamadas: string[] = []
  const banco: Banco = {
    async conferirCodigo(telefone, codigo) {
      chamadas.push(`conferir:${telefone}:${codigo}`)
      return { perfilId: opcoes.perfilId === undefined ? 'conta-1' : opcoes.perfilId, bloqueada: opcoes.bloqueada ?? false }
    },
    async trocarSenha(perfilId, senha) {
      chamadas.push(`trocar:${perfilId}:${senha}`)
      return opcoes.trocar ?? true
    },
    async renovarCodigo(perfilId) {
      chamadas.push(`renovar:${perfilId}`)
      return opcoes.renovar === undefined ? 'NEWC-2345-6789' : opcoes.renovar
    },
  }
  return { banco, chamadas }
}

const PEDIDO_BOM = { telefone: '(81) 98888-6666', codigo: 'k7qm-4txd-9hwb', senha: 'senhaNova123' }

test('limparTelefone aceita máscara e o 55, e recusa o que não é telefone', () => {
  assert.equal(limparTelefone('(81) 98888-6666'), '81988886666')
  assert.equal(limparTelefone('+55 81 98888-6666'), '81988886666')
  assert.equal(limparTelefone('8133334444'), '8133334444')
  assert.equal(limparTelefone('123'), '')
  assert.equal(limparTelefone(null), '')
})

test('limparCodigo aceita hífen, espaço e minúsculas, e só vale com 12 caracteres', () => {
  assert.equal(limparCodigo('k7qm-4txd-9hwb'), 'K7QM4TXD9HWB')
  assert.equal(limparCodigo('K7QM 4TXD 9HWB'), 'K7QM4TXD9HWB')
  assert.equal(limparCodigo('K7QM'), '')
  assert.equal(limparCodigo(undefined), '')
})

test('senhaValida pede 8+ caracteres, com letra e número', () => {
  assert.equal(senhaValida('senhaNova123'), true)
  assert.equal(senhaValida('curta1a'), false)
  assert.equal(senhaValida('somenteletras'), false)
  assert.equal(senhaValida('12345678'), false)
  assert.equal(senhaValida(12345678), false)
})

test('caminho feliz: confere, troca a senha, renova o código e devolve o novo', async () => {
  const { banco, chamadas } = bancoFalso()
  const r = await recuperarSenha(PEDIDO_BOM, banco)

  assert.equal(r.status, 200)
  assert.equal(r.corpo.ok, true)
  assert.equal(r.corpo.codigo_novo, 'NEWC-2345-6789')
  assert.deepEqual(chamadas, ['conferir:81988886666:K7QM4TXD9HWB', 'trocar:conta-1:senhaNova123', 'renovar:conta-1'])
})

test('formato errado nunca chega no banco (não gasta tentativa)', async () => {
  for (const ruim of [
    { ...PEDIDO_BOM, telefone: '123' },
    { ...PEDIDO_BOM, codigo: 'curto' },
    { ...PEDIDO_BOM, senha: 'fraca' },
    null,
    'texto solto',
  ]) {
    const { banco, chamadas } = bancoFalso()
    const r = await recuperarSenha(ruim, banco)
    assert.equal(r.status, 400)
    assert.deepEqual(chamadas, [])
  }
})

test('código errado ou telefone inexistente: mesma frase, e a senha não é tocada', async () => {
  const { banco, chamadas } = bancoFalso({ perfilId: null })
  const r = await recuperarSenha(PEDIDO_BOM, banco)

  assert.equal(r.status, 400)
  assert.match(String(r.corpo.erro), /Telefone ou código incorretos/)
  assert.deepEqual(chamadas, ['conferir:81988886666:K7QM4TXD9HWB'])
})

test('conta bloqueada devolve 429 e não troca nada', async () => {
  const { banco, chamadas } = bancoFalso({ bloqueada: true, perfilId: null })
  const r = await recuperarSenha(PEDIDO_BOM, banco)

  assert.equal(r.status, 429)
  assert.equal(chamadas.length, 1)
})

test('se a troca da senha falhar, o código NÃO é renovado (o antigo continua valendo)', async () => {
  const { banco, chamadas } = bancoFalso({ trocar: false })
  const r = await recuperarSenha(PEDIDO_BOM, banco)

  assert.equal(r.status, 500)
  assert.ok(!chamadas.some((c) => c.startsWith('renovar')))
})

test('se só a renovação falhar, a senha já trocou e a resposta avisa', async () => {
  const { banco } = bancoFalso({ renovar: null })
  const r = await recuperarSenha(PEDIDO_BOM, banco)

  assert.equal(r.status, 200)
  assert.equal(r.corpo.codigo_novo, null)
  assert.match(String(r.corpo.aviso), /gere um código novo/)
})

test('a resposta nunca devolve telefone, senha nem o código usado', async () => {
  const { banco } = bancoFalso()
  const texto = JSON.stringify((await recuperarSenha(PEDIDO_BOM, banco)).corpo)

  assert.ok(!texto.includes('81988886666'))
  assert.ok(!texto.includes('senhaNova123'))
  assert.ok(!texto.includes('K7QM'))
})
