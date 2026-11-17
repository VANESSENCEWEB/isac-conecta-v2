// =============================================================================
// TESTES DA SENHA PROVISÓRIA (sem rede e sem banco: um "banco falso" responde)
//
// Como rodar (na pasta do projeto):
//   node --test --experimental-strip-types "supabase/functions/senha-provisoria/testes/*.test.ts"
//   ou, com Deno:  deno test supabase/functions/senha-provisoria/testes/
// =============================================================================

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { gerarSenhaProvisoria, limparIdDaConta, senhaValida } from '../regras.ts'
import { criarSenhaProvisoria, type Banco } from '../processar.ts'

const ID_MARIA = '00000000-0000-4000-a000-000000000002'
const ID_EQUIPE = '00000000-0000-4000-a000-000000000001'

// Banco falso que anota o que foi chamado.
function bancoFalso(
  opcoes: { autorizar?: { ok: true; nome: string; moderador: string } | { ok: false; mensagem: string }; trocar?: boolean; registrar?: boolean } = {},
) {
  const chamadas: string[] = []
  const banco: Banco = {
    async autorizar(perfilId) {
      chamadas.push(`autorizar:${perfilId}`)
      return opcoes.autorizar ?? { ok: true, nome: 'Maria', moderador: ID_EQUIPE }
    },
    async trocarSenha(perfilId, senha) {
      chamadas.push(`trocar:${perfilId}:${senha}`)
      return opcoes.trocar ?? true
    },
    async registrar(perfilId, moderador) {
      chamadas.push(`registrar:${perfilId}:${moderador}`)
      return opcoes.registrar ?? true
    },
  }
  return { banco, chamadas }
}

const SENHA_FIXA = 'K7QM4TXD9H'
const gerarFixa = () => SENHA_FIXA

test('limparIdDaConta aceita só o formato de id e deixa em minúsculas', () => {
  assert.equal(limparIdDaConta(ID_MARIA.toUpperCase()), ID_MARIA)
  assert.equal(limparIdDaConta(`  ${ID_MARIA}  `), ID_MARIA)
  assert.equal(limparIdDaConta('maria'), '')
  assert.equal(limparIdDaConta("x'; drop table perfis; --"), '')
  assert.equal(limparIdDaConta(undefined), '')
})

test('a senha gerada sempre vale como senha do app, usa só letras e números fáceis de ler', () => {
  for (let i = 0; i < 500; i++) {
    const senha = gerarSenhaProvisoria()
    assert.equal(senha.length, 10)
    assert.ok(senhaValida(senha), `senha inválida: ${senha}`)
    assert.match(senha, /^[A-HJ-NP-Z2-9]{10}$/, 'só pode ter letras sem I e O e números de 2 a 9')
  }
})

test('duas senhas seguidas não saem iguais (sorteio de verdade)', () => {
  const senhas = new Set(Array.from({ length: 50 }, () => gerarSenhaProvisoria()))
  assert.equal(senhas.size, 50)
})

test('sem número no sorteio, sorteia de novo até ter letra e número', () => {
  // Só letras na 1ª vez (índices 0 a 9), letras e números na 2ª (índice 24 vira "2").
  const rodadas = [
    new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
    new Uint8Array([0, 24, 2, 25, 4, 26, 6, 27, 8, 28]),
  ]
  let vez = 0
  const senha = gerarSenhaProvisoria(() => rodadas[vez++])
  assert.equal(senha, 'A2C3E4G5J6')
  assert.equal(vez, 2)
})

test('caminho feliz: autoriza, troca a senha, registra e devolve a senha uma vez', async () => {
  const { banco, chamadas } = bancoFalso()
  const resposta = await criarSenhaProvisoria({ perfil_id: ID_MARIA }, banco, gerarFixa)

  assert.equal(resposta.status, 200)
  assert.deepEqual(resposta.corpo, { ok: true, nome: 'Maria', senha: SENHA_FIXA, aviso: '' })
  assert.deepEqual(chamadas, [
    `autorizar:${ID_MARIA}`,
    `trocar:${ID_MARIA}:${SENHA_FIXA}`,
    `registrar:${ID_MARIA}:${ID_EQUIPE}`,
  ])
})

test('id da conta ruim: erro 400 e o banco nem é chamado', async () => {
  for (const corpo of [{}, { perfil_id: 'maria' }, { perfil_id: 123 }, null, 'texto', undefined]) {
    const { banco, chamadas } = bancoFalso()
    const resposta = await criarSenhaProvisoria(corpo, banco, gerarFixa)
    assert.equal(resposta.status, 400)
    assert.deepEqual(chamadas, [])
  }
})

test('quem não é da equipe: erro 403 e a senha NÃO é trocada', async () => {
  const { banco, chamadas } = bancoFalso({ autorizar: { ok: false, mensagem: 'Só a equipe do ISAC pode gerar senha provisória.' } })
  const resposta = await criarSenhaProvisoria({ perfil_id: ID_MARIA }, banco, gerarFixa)

  assert.equal(resposta.status, 403)
  assert.equal(resposta.corpo.senha, undefined)
  assert.deepEqual(chamadas, [`autorizar:${ID_MARIA}`])
})

test('os outros avisos do banco ganham o status certo e nada é trocado', async () => {
  const casos: [string, number][] = [
    ['Você não pode gerar senha provisória para a sua própria conta.', 400],
    ['Conta não encontrada.', 404],
    ['Não dá para gerar senha provisória para alguém da equipe do ISAC.', 400],
    ['Já foi gerada uma senha para esta conta agora há pouco. Espere um minuto.', 429],
  ]

  for (const [mensagem, status] of casos) {
    const { banco, chamadas } = bancoFalso({ autorizar: { ok: false, mensagem } })
    const resposta = await criarSenhaProvisoria({ perfil_id: ID_MARIA }, banco, gerarFixa)
    assert.equal(resposta.status, status, mensagem)
    assert.equal(resposta.corpo.erro, mensagem)
    assert.equal(chamadas.length, 1, 'só autorizou: não trocou nem registrou')
  }
})

test('erro técnico do banco vira frase genérica, sem vazar detalhe', async () => {
  const { banco } = bancoFalso({ autorizar: { ok: false, mensagem: 'relation "perfis_privados" does not exist (42P01)' } })
  const resposta = await criarSenhaProvisoria({ perfil_id: ID_MARIA }, banco, gerarFixa)

  assert.equal(resposta.status, 500)
  assert.ok(!String(resposta.corpo.erro).includes('perfis_privados'))
})

test('se a troca da senha falhar: erro 500, nada é registrado e a senha não aparece', async () => {
  const { banco, chamadas } = bancoFalso({ trocar: false })
  const resposta = await criarSenhaProvisoria({ perfil_id: ID_MARIA }, banco, gerarFixa)

  assert.equal(resposta.status, 500)
  assert.equal(resposta.corpo.senha, undefined)
  assert.ok(!JSON.stringify(resposta.corpo).includes(SENHA_FIXA))
  assert.ok(!chamadas.some((chamada) => chamada.startsWith('registrar')), 'não registra se a senha não mudou')
})

test('se o registro falhar, a senha JÁ mudou: a equipe recebe a senha com um aviso', async () => {
  const { banco } = bancoFalso({ registrar: false })
  const resposta = await criarSenhaProvisoria({ perfil_id: ID_MARIA }, banco, gerarFixa)

  assert.equal(resposta.status, 200)
  assert.equal(resposta.corpo.senha, SENHA_FIXA)
  assert.match(String(resposta.corpo.aviso), /registro não foi salvo/)
})
