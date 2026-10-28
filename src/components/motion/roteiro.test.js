// Testes do roteiro da animação (lógica pura, sem navegador).
// Como rodar, na pasta do projeto:
//   node --test src/components/motion/roteiro.test.js

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  contadoresParciais, escolherAnimados, etiquetaDoItem, juntarIncluidos, mascararTelefone,
  mascararTelefonesNoTexto, proximoQuadro, separarTrechos, tituloDaFase, textoDoMotivo } from './roteiro.js'

test('o ciclo de cada item segue: entra → lê → extrai → card, e passa para o próximo', () => {
  assert.deepEqual(proximoQuadro({ indice: 0, subpasso: 'entra' }, 2), { indice: 0, subpasso: 'le' })
  assert.deepEqual(proximoQuadro({ indice: 0, subpasso: 'card' }, 2), { indice: 1, subpasso: 'entra' })
  assert.equal(proximoQuadro({ indice: 1, subpasso: 'card' }, 2), null)
})

test('se houver golpe depois dos primeiros, ele entra na animação', () => {
  const itens = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4, alerta: 'Pede pagamento adiantado' }]
  const animados = escolherAnimados(itens, 3)
  assert.equal(animados.length, 3)
  assert.equal(animados[2].id, 4)
})

test('contadores sobem conforme os cards nascem', () => {
  const animados = [{}, { repetido_na_conversa: true }, { alerta: 'x' }]
  assert.deepEqual(contadoresParciais({ mensagens_lidas: 30 }, animados, 2), { lidas: 20, anuncios: 1, paraRevisar: 0 })
  assert.deepEqual(contadoresParciais({ mensagens_lidas: 30 }, animados, 3), { lidas: 30, anuncios: 2, paraRevisar: 1 })
})

test('telefone aparece mascarado no chip e na bolha', () => {
  assert.equal(mascararTelefone('81997012210'), '9 9701-••••')
  assert.equal(mascararTelefone(null), '')
  assert.equal(mascararTelefonesNoTexto('zap 81 99900-1001 ok'), 'zap 81 99900-•••• ok')
  assert.ok(!mascararTelefonesNoTexto('chama 99701-2210').includes('2210'))
})

test('etiqueta: golpe, proibido, repetido e confiança', () => {
  assert.equal(etiquetaDoItem({ alerta: 'Pede pagamento adiantado' }).texto, 'Possível golpe')
  assert.equal(etiquetaDoItem({ alerta: 'Item proibido: armas' }).texto, 'Item proibido')
  assert.equal(etiquetaDoItem({ repetido_na_conversa: true }).tipo, 'repetido')
  assert.equal(etiquetaDoItem({ confianca: 0.9 }).tipo, 'ok')
  assert.equal(etiquetaDoItem({ confianca: 0.4 }).texto, 'Confira na revisão')
})

test('título do final no singular, no plural e sem anúncios', () => {
  assert.equal(tituloDaFase('pronto', { anuncios: 1 }), 'Pronto! 1 anúncio organizado')
  assert.equal(tituloDaFase('pronto', { anuncios: 38 }), 'Pronto! 38 anúncios organizados')
  assert.equal(tituloDaFase('pronto', { anuncios: 0 }), 'Não achamos anúncios nesta conversa')
})

test('destaca o preço e o contato dentro da mensagem, sem pegar outros números', () => {
  const trechos = separarTrechos('Vendo fogão 4 bocas 250 zap 81 99900-••••', 250)
  assert.deepEqual(trechos.filter((t) => t.tipo).map((t) => [t.tipo, t.texto.trim()]), [['preco', '250'], ['contato', '81 99900-••••']])
  assert.ok(!trechos.some((t) => t.tipo === 'preco' && t.texto.includes('4')), '"4 bocas" não é preço')
})

test('"É anúncio": o item incluído entra na lista, sai das ignoradas e muda os números', () => {
  const resultado = {
    resumo: { mensagens_lidas: 3, anuncios: 1, para_revisar: 0, ignoradas: 2 },
    itens: [{ indice: 0, titulo: 'Fogão' }],
    ignoradas: [{ indice: 1, texto: 'sofá', motivo: 'conversa' }, { indice: 2, texto: 'bom dia', motivo: 'conversa' }],
  }
  const final = juntarIncluidos(resultado, [{ indice: 1, titulo: 'Sofá', incluido_manual: true }])
  assert.equal(final.itens.length, 2)
  assert.deepEqual(final.ignoradas.map((m) => m.indice), [2])
  assert.equal(final.resumo.anuncios, 2)
  assert.equal(final.resumo.ignoradas, 1)
  assert.equal(resultado.itens.length, 1, 'a resposta original não pode mudar')
  assert.equal(etiquetaDoItem(final.itens[1]).texto, 'Você incluiu')
})

test('o aviso diz por que a IA não foi usada', () => {
  assert.match(textoDoMotivo('sem_chave'), /LLM_API_KEY/)
  assert.match(textoDoMotivo('http_401'), /recusada/)
  assert.match(textoDoMotivo('http_429'), /limite/)
  assert.match(textoDoMotivo('http_500'), /500/)
  assert.equal(textoDoMotivo(null), 'A IA estava indisponível agora.')
})
