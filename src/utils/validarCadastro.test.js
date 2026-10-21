import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cadastroEstaValido,
  dddExiste,
  digitosDoTelefone,
  erroDaConfirmacao,
  erroDoBairro,
  erroDoNome,
  erroDoTelefone,
  formatarNome,
  limparNome,
  mascararTelefone,
  nomeValido,
  regrasDaSenha,
  senhasIguais,
} from './validarCadastro.js'

const CONTA_BOA = {
  nome: 'Maria da Silva',
  telefone: '(81) 9 9999-9999',
  bairro: 'Vila Social',
  senha: 'bairro123',
  confirmacao: 'bairro123',
  aceitou: true,
}

test('limpa número e símbolo do nome, e corta em 40', () => {
  assert.equal(limparNome('Maria 123!'), 'Maria ')
  assert.equal(limparNome("D'Ávila-Souza"), "D'Ávila-Souza")
  assert.equal(limparNome('a'.repeat(50)).length, 40)
})

test('formata o nome só quando a gente pede, e deixa a partícula minúscula', () => {
  assert.equal(formatarNome('maria da silva'), 'Maria da Silva')
  assert.equal(formatarNome('JOÃO E MARIA'), 'João e Maria')
  assert.equal(formatarNome('ana-maria dos santos'), 'Ana-Maria dos Santos')
  assert.equal(formatarNome('  de souza  '), 'De Souza')
  assert.equal(formatarNome('MARIA DAS DORES'), 'Maria das Dores')
})

test('nome precisa ter de 2 a 40 letras', () => {
  assert.equal(nomeValido('Jo'), true)
  assert.equal(nomeValido('A'), false)
  assert.equal(erroDoNome(' '), 'Escreva seu nome, com pelo menos 2 letras.')
  assert.equal(erroDoNome('Maria'), '')
})

test('máscara do celular cresce no formato (81) 9 9999-9999', () => {
  assert.equal(mascararTelefone('8'), '(8')
  assert.equal(mascararTelefone('81'), '(81)')
  assert.equal(mascararTelefone('819'), '(81) 9')
  assert.equal(mascararTelefone('8199'), '(81) 9 9')
  assert.equal(mascararTelefone('8199999'), '(81) 9 9999')
  assert.equal(mascararTelefone('81999999'), '(81) 9 9999-9')
  assert.equal(mascararTelefone('81999999999'), '(81) 9 9999-9999')
  assert.equal(mascararTelefone('(81) 99999-9999'), '(81) 9 9999-9999')
  assert.equal(digitosDoTelefone('(81) 9 9999-9999'), '81999999999')
})

test('telefone incompleto, DDD falso e celular sem 9', () => {
  assert.equal(erroDoTelefone(''), 'Informe o celular com DDD.')
  assert.equal(erroDoTelefone('(81) 9 9999-999'), 'Falta 1 número')
  assert.equal(erroDoTelefone('81999'), 'Faltam 6 números')
  assert.equal(erroDoTelefone('00999999999'), 'Esse DDD não existe')
  assert.equal(erroDoTelefone('81899999999'), 'Celular começa com 9 depois do DDD')
  assert.equal(erroDoTelefone('(81) 9 9999-9999'), '')
  assert.equal(dddExiste('81'), true)
  assert.equal(dddExiste('23'), false)
})

test('checklist da senha e confirmação', () => {
  assert.deepEqual(regrasDaSenha('abc'), { caracteres: false, letra: true, numero: false, valida: false })
  assert.deepEqual(regrasDaSenha('abcd1234'), { caracteres: true, letra: true, numero: true, valida: true })
  assert.equal(senhasIguais('abcd1234', 'abcd1234'), true)
  assert.equal(senhasIguais('abcd1234', 'abcd1235'), false)
  assert.equal(senhasIguais('', ''), false)
  assert.equal(erroDaConfirmacao('abcd1234', ''), 'Repita a senha.')
  assert.equal(erroDaConfirmacao('abcd1234', 'outra123'), 'As senhas não são iguais.')
  assert.equal(erroDaConfirmacao('abcd1234', 'abcd1234'), '')
})

test('bairro e o formulário inteiro', () => {
  assert.equal(erroDoBairro('  '), 'Informe o bairro.')
  assert.equal(erroDoBairro('Gaibu'), '')
  assert.equal(cadastroEstaValido(CONTA_BOA), true)
  assert.equal(cadastroEstaValido({ ...CONTA_BOA, aceitou: false }), false)
  assert.equal(cadastroEstaValido({ ...CONTA_BOA, telefone: '(81) 8 9999-9999' }), false)
})
