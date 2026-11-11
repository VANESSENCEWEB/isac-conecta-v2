import assert from 'node:assert/strict'
import test from 'node:test'
import {
  codigoDaMensagem,
  finalDoTelefone,
  formatarCodigo,
  linkDeConfirmado,
  mensagemDoErroDaConfirmacao,
  mensagemDoErroDoCodigo,
  montarLinkDeConfirmacao,
  montarMensagemDeConfirmacao,
  telefoneDoRemetente,
  telefoneEstaConfirmado,
} from './confirmarTelefone.js'

test('confirmado: pelo código, equipe ou comércio verificado', () => {
  assert.equal(telefoneEstaConfirmado({ confirmadoEm: '2026-11-11T10:00:00Z', papel: 'morador' }), true)
  assert.equal(telefoneEstaConfirmado({ papel: 'moderador' }), true)
  assert.equal(telefoneEstaConfirmado({ papel: 'comercio', verificado: true }), true)
  assert.equal(telefoneEstaConfirmado({ papel: 'morador' }), false)
  assert.equal(telefoneEstaConfirmado({ papel: 'comercio', verificado: false }), false)
  assert.equal(telefoneEstaConfirmado(), false)
})

test('formatarCodigo mostra em dois blocos e recusa o que não é código', () => {
  assert.equal(formatarCodigo('482913'), '482 913')
  assert.equal(formatarCodigo('012345'), '012 345')
  assert.equal(formatarCodigo('12345'), '')
  assert.equal(formatarCodigo(null), '')
})

test('a mensagem leva o código sem espaço', () => {
  assert.match(montarMensagemDeConfirmacao('482 913'), /Meu código é 482913\.$/)
})

test('o link abre o WhatsApp do ISAC com o texto codificado', () => {
  const link = montarLinkDeConfirmacao('55 81 99999-0000', '482913')
  assert.ok(link.startsWith('https://wa.me/5581999990000?text='))
  assert.equal(decodeURIComponent(link.split('text=')[1]), montarMensagemDeConfirmacao('482913'))
  assert.equal(link.includes(' '), false, 'o texto vai codificado')
})

test('sem número do ISAC ou sem código, não monta link', () => {
  assert.equal(montarLinkDeConfirmacao('', '482913'), '')
  assert.equal(montarLinkDeConfirmacao('5581999990000', ''), '')
})

test('finalDoTelefone mostra só os 4 últimos números', () => {
  assert.equal(finalDoTelefone('81988887777'), '7777')
  assert.equal(finalDoTelefone('12'), '')
})

test('erros do banco viram frases simples', () => {
  assert.match(mensagemDoErroDoCodigo({ message: 'Espere um minuto para gerar outro código.' }), /Espere um minuto/)
  assert.match(mensagemDoErroDoCodigo({ message: 'Failed to fetch' }), /Sem conexão/)
  assert.match(
    mensagemDoErroDoCodigo({ message: 'Could not find the function public.gerar_codigo_telefone' }),
    /ainda não está ligada/,
  )
  assert.match(mensagemDoErroDoCodigo({ message: 'qualquer coisa' }), /Tente de novo/)
})

test('equipe: número de quem mandou, do jeito que o WhatsApp mostra', () => {
  assert.equal(telefoneDoRemetente('+55 81 98888-7777'), '81988887777')
  assert.equal(telefoneDoRemetente('5581988887777'), '81988887777')
  assert.equal(telefoneDoRemetente('(81) 9 8888-7777'), '81988887777')
  assert.equal(telefoneDoRemetente('+55 81 3333-4444'), '8133334444')
  assert.equal(telefoneDoRemetente(''), '')
})

test('equipe: acha o código no que foi colado', () => {
  assert.equal(codigoDaMensagem('482913'), '482913')
  assert.equal(codigoDaMensagem('482 913'), '482913')
  assert.equal(codigoDaMensagem(montarMensagemDeConfirmacao('482913')), '482913')
  assert.equal(codigoDaMensagem('Meu código é 482 913, obrigada'), '482913')
  assert.equal(codigoDaMensagem('48291'), '')
  assert.equal(codigoDaMensagem('meu número é 81988887777'), '')
  assert.equal(codigoDaMensagem('111111 ou 222222'), '')
  assert.equal(codigoDaMensagem(''), '')
})

test('equipe: link para avisar que confirmou', () => {
  const link = linkDeConfirmado('81988887777')
  assert.ok(link.startsWith('https://wa.me/5581988887777?text='))
  assert.ok(decodeURIComponent(link).includes('Seu WhatsApp foi confirmado'))
  assert.equal(linkDeConfirmado('123'), '')
})

test('equipe: erros do banco viram frases simples', () => {
  assert.equal(
    mensagemDoErroDaConfirmacao({ message: 'O código venceu. Peça para a pessoa gerar outro no app.' }),
    'O código venceu. Peça para a pessoa gerar outro no app.',
  )
  assert.equal(mensagemDoErroDaConfirmacao({ message: 'Failed to fetch' }), 'Sem conexão. Verifique a internet e tente de novo.')
  assert.match(mensagemDoErroDaConfirmacao({ message: 'function public.confirmar_telefone does not exist' }), /migration 017/)
  assert.equal(mensagemDoErroDaConfirmacao({ message: 'syntax error at or near' }), 'Não foi possível confirmar agora. Tente de novo.')
})
