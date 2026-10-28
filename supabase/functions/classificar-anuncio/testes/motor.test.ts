// =============================================================================
// TESTES AUTOMÁTICOS DO MOTOR DE IA
// Não chamam a IA de verdade: uma "IA falsa" responde no lugar.
//
// Como rodar (na pasta do projeto):
//   node --test --experimental-strip-types "supabase/functions/classificar-anuncio/testes/*.test.ts"
//   ou, com Deno:  deno test supabase/functions/classificar-anuncio/testes/
// =============================================================================

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { separarMensagens } from '../separar-mensagens.ts'
import { rascunhoLocal, valeMandarParaIA, normalizarTelefone } from '../motor-local.ts'
import { validarItem } from '../validar.ts'
import { marcarRepetidos } from '../duplicados.ts'
import { processarTexto } from '../processar.ts'
import { EXEMPLOS } from './exemplos.ts'


// -----------------------------------------------------------------------------
// IA FALSA: responde como a Groq responderia, sem internet.
// Guarda o que recebeu, para os testes de privacidade conferirem.
// -----------------------------------------------------------------------------
function iaFalsa(resposta: { status?: number; conteudo?: string }) {
  const pedidos: string[] = []
  const buscar = async (_url: string | URL | Request, opcoes?: RequestInit) => {
    pedidos.push(String(opcoes?.body ?? ''))
    return new Response(
      JSON.stringify({ choices: [{ message: { content: resposta.conteudo ?? '{"itens":[]}' } }] }),
      { status: resposta.status ?? 200 },
    )
  }
  return { config: { chave: 'chave-de-teste', modelo: 'teste', urlBase: 'https://ia.falsa', buscar: buscar as typeof fetch }, pedidos }
}


// -----------------------------------------------------------------------------
// 1. SEPARAR MENSAGENS
// -----------------------------------------------------------------------------
test('separa o .txt do Android, junta linhas quebradas e tira os nomes', () => {
  const txt = [
    '20/10/2026 08:14 - Jéssica Souza: Vendo fogão 4 bocas',
    'seminovo, 250',
    '20/10/2026 08:15 - Fulano entrou usando o link de convite',
    '20/10/2026 08:16 - Carlos: <Mídia oculta>',
  ].join('\n')
  const mensagens = separarMensagens(txt)
  assert.equal(mensagens.length, 1)
  assert.equal(mensagens[0].texto, 'Vendo fogão 4 bocas\nseminovo, 250')
  assert.ok(!JSON.stringify(mensagens).includes('Jéssica'), 'o nome não pode sair daqui')
})

test('separa o .txt do iPhone em português e em inglês (AM/PM, nome como telefone)', () => {
  const txt = [
    '[20/10/2026, 08:14:33] Ana: Alugo kitnet 700',
    '[10/20/26, 8:15:02 AM] +55 81 90000-0000: Faço frete 99777-8888',
    '[10/20/26, 8:16:00 AM] - As mensagens e as ligações são protegidas com a criptografia de ponta a ponta.',
    '[10/20/26, 8:17:00 AM] +55 81 90000-0001: Aguardando mensagem. Essa ação pode levar alguns instantes.',
  ].join('\n')
  const mensagens = separarMensagens(txt)
  assert.deepEqual(mensagens.map((m) => m.texto), ['Alugo kitnet 700', 'Faço frete 99777-8888'])
  assert.notEqual(mensagens[0].pessoa, mensagens[1].pessoa, 'pessoas diferentes ganham apelidos diferentes')
})

test('texto colado: uma mensagem por linha, ou por bloco quando há linha em branco', () => {
  assert.equal(separarMensagens('vendo bola\nvendo sofá\n').length, 2)
  assert.equal(separarMensagens('vendo bola\nnova\n\nvendo sofá').length, 2)
})

test('esconde e-mail e CPF antes de mandar para a IA', () => {
  const [mensagem] = separarMensagens('Vendo notebook, contato ana@exemplo.com cpf 123.456.789-00')
  assert.ok(!mensagem.texto.includes('ana@exemplo.com'))
  assert.ok(!mensagem.texto.includes('123.456.789-00'))
})


// -----------------------------------------------------------------------------
// 2. MOTOR LOCAL NOS 20 EXEMPLOS (o plano B precisa acertar todos)
// -----------------------------------------------------------------------------
EXEMPLOS.forEach((exemplo, indice) => {
  test(`motor local · exemplo ${indice + 1}: ${exemplo.texto.slice(0, 40)}`, () => {
    const rascunho = rascunhoLocal(indice, exemplo.texto)
    const esperado = exemplo.esperado

    assert.equal(rascunho.eh_anuncio, esperado.eh_anuncio, 'é ou não é anúncio')
    if (!esperado.eh_anuncio) return

    assert.ok(valeMandarParaIA(exemplo.texto), 'o pré-filtro não pode barrar um anúncio')
    if (esperado.categoria) assert.equal(rascunho.categoria, esperado.categoria, 'categoria')
    if ('preco' in esperado) assert.equal(rascunho.preco, esperado.preco, 'preço')
    if (esperado.tipo_preco) assert.equal(rascunho.tipo_preco, esperado.tipo_preco, 'tipo do preço')
    if ('whatsapp' in esperado) assert.equal(rascunho.whatsapp, esperado.whatsapp, 'WhatsApp')
    if ('tem_alerta' in esperado) assert.equal(Boolean(rascunho.alerta), esperado.tem_alerta, 'alerta')
  })
})

test('telefone: tira o 55, assume DDD 81 e recusa número curto', () => {
  assert.equal(normalizarTelefone('+55 (81) 99999-0000'), '81999990000')
  assert.equal(normalizarTelefone('99999-0000'), '81999990000')
  assert.equal(normalizarTelefone('1234'), null)
})


// -----------------------------------------------------------------------------
// 3. VALIDAÇÃO DO QUE A IA DEVOLVE
// -----------------------------------------------------------------------------
test('validar: corrige o que a IA mandar torto', () => {
  const item = validarItem({
    eh_anuncio: true,
    categoria: 'eletronicos',        // não existe no app
    titulo: '🔥🔥 notebook gamer top 🔥',
    preco: 'R$ 1.250,50',
    tipo_preco: 'valor',
    whatsapp: '+55 (81) 98888-7777',
    confianca: 7,                    // fora de 0 a 1
  }, 'notebook gamer top 1.250,50', 0)

  assert.ok(item)
  assert.equal(item.categoria, null, 'categoria inventada vira null (a pessoa escolhe na Revisão)')
  assert.equal(item.titulo, 'Notebook gamer top')
  assert.equal(item.preco, 1250.5)
  assert.equal(item.whatsapp, '81988887777')
  assert.equal(item.confianca, 1)
})

test('validar: "não é anúncio" some, e grátis vira preço 0', () => {
  assert.equal(validarItem({ eh_anuncio: false }, 'bom dia', 0), null)
  const gratis = validarItem({ eh_anuncio: true, categoria: 'eventos', titulo: 'Feira', preco: 50, tipo_preco: 'gratis' }, 'feira', 0)
  assert.equal(gratis?.preco, 0)
})

test('validar: o alerta das regras entra mesmo quando a IA não avisa', () => {
  const item = validarItem(
    { eh_anuncio: true, categoria: 'produtos', titulo: 'iPhone 15', preco: 900, tipo_preco: 'valor', alerta: null },
    'iPhone 15 lacrado R$ 900 só pix adiantado', 0,
  )
  assert.ok(item?.alerta?.includes('adiantado'))
})


// -----------------------------------------------------------------------------
// 4. REPETIDOS
// -----------------------------------------------------------------------------
test('repetidos: o mesmo anúncio duas vezes fica no mesmo grupo', () => {
  const a = rascunhoLocal(0, 'Vendo fogão 4 bocas seminovo 250 zap 81 99900-1001')
  const b = rascunhoLocal(1, 'fogão 4 bocas seminovo ainda disponível 250')
  const [primeiro, segundo] = marcarRepetidos([a, b], [])
  assert.ok(primeiro.grupo_duplicado)
  assert.equal(primeiro.grupo_duplicado, segundo.grupo_duplicado)
  assert.equal(segundo.repetido_na_conversa, true)
})

test('repetidos: avisa quando a pessoa já publicou igual no app', () => {
  const a = rascunhoLocal(0, 'Vendo fogão 4 bocas seminovo 250')
  const [final] = marcarRepetidos([a], [{ id: 'abc', titulo: 'Fogão 4 bocas seminovo', preco: 250, whatsapp: null }])
  assert.equal(final.ja_publicado_id, 'abc')
})


// -----------------------------------------------------------------------------
// 5. O FLUXO COMPLETO (processar)
// -----------------------------------------------------------------------------
const CONVERSA = [
  '20/10/2026 08:00 - Maria da Silva: Bom dia, grupo! Alguém viu um cachorro caramelo?',
  '20/10/2026 08:14 - Jéssica Souza: Vendo fogão 4 bocas seminovo 250 zap 81 99900-1001',
  '20/10/2026 08:20 - Zé: iPhone 15 lacrado R$ 900, só pix adiantado',
].join('\n')

test('sem chave da IA: usa o motor local (plano B) e a tela continua funcionando', async () => {
  const resultado = await processarTexto(CONVERSA, null)
  assert.equal(resultado.fonte, 'local')
  assert.equal(resultado.resumo.mensagens_lidas, 3)
  assert.equal(resultado.resumo.anuncios, 2)
  assert.equal(resultado.resumo.para_revisar, 1)
  assert.equal(resultado.resumo.ignoradas, 1)
})

test('com a IA respondendo: usa a resposta dela, validada', async () => {
  const { config } = iaFalsa({
    conteudo: JSON.stringify({ itens: [
      { indice: 1, eh_anuncio: true, categoria: 'produtos', titulo: 'Fogão 4 bocas seminovo', preco: 250, tipo_preco: 'valor', whatsapp: '81999001001', confianca: 0.95 },
      { indice: 2, eh_anuncio: true, categoria: 'produtos', titulo: 'iPhone 15 lacrado', preco: 900, tipo_preco: 'valor', alerta: 'Pagamento adiantado', confianca: 0.9 },
    ] }),
  })
  const resultado = await processarTexto(CONVERSA, config)
  assert.equal(resultado.fonte, 'ia')
  assert.equal(resultado.itens.length, 2)
  assert.equal(resultado.itens[0].confianca, 0.95)
  assert.ok(resultado.itens[1].alerta)
})

test('IA fora do ar (erro 500) ou JSON quebrado: cai no plano B sem erro', async () => {
  for (const falha of [{ status: 500 }, { conteudo: 'desculpe, não consegui' }]) {
    const { config } = iaFalsa(falha)
    const resultado = await processarTexto(CONVERSA, config)
    assert.equal(resultado.fonte, 'local')
    assert.equal(resultado.resumo.anuncios, 2)
  }
})

test('PRIVACIDADE: nome de quem escreveu nunca vai para a IA', async () => {
  const { config, pedidos } = iaFalsa({})
  await processarTexto(CONVERSA, config)
  const enviado = pedidos.join(' ')
  for (const nome of ['Maria da Silva', 'Jéssica Souza']) assert.ok(!enviado.includes(nome), `${nome} vazou`)
})

test('PRIVACIDADE: conversa comum nem é enviada para a IA', async () => {
  const { config, pedidos } = iaFalsa({})
  await processarTexto(CONVERSA, config)
  assert.ok(!pedidos.join(' ').includes('cachorro caramelo'))
})


// -----------------------------------------------------------------------------
// 6. CONVERSAS IGNORADAS E O MODO "É ANÚNCIO"
// -----------------------------------------------------------------------------
test('ignoradas: a resposta traz o que ficou de fora, com o motivo e sem o nome', async () => {
  const resultado = await processarTexto(CONVERSA, null)
  assert.equal(resultado.ignoradas.length, 1)
  assert.equal(resultado.ignoradas[0].motivo, 'conversa')
  assert.ok(resultado.ignoradas[0].texto.includes('cachorro caramelo'))
  assert.ok(!JSON.stringify(resultado.ignoradas).includes('Maria da Silva'), 'o nome não pode voltar')
})

test('ignoradas: quando a IA lê e diz que não é anúncio, o motivo é "ia"', async () => {
  const { config } = iaFalsa({ conteudo: JSON.stringify({ itens: [
    { indice: 1, eh_anuncio: false },
    { indice: 2, eh_anuncio: true, categoria: 'produtos', titulo: 'iPhone 15', preco: 900, tipo_preco: 'valor', confianca: 0.9 },
  ] }) })
  const resultado = await processarTexto(CONVERSA, config)
  const fogao = resultado.ignoradas.find((ignorada) => ignorada.indice === 1)
  assert.equal(fogao?.motivo, 'ia')
})

test('"é anúncio": uma mensagem que o pré-filtro ignoraria vira card, mesmo sem a IA', async () => {
  const texto = 'tenho um sofá pra passar adiante\nquem quiser chama'
  const resultado = await processarTexto(texto, null, [], { forcarAnuncio: true })
  assert.equal(resultado.itens.length, 1, 'vira exatamente um card')
  assert.equal(resultado.resumo.mensagens_lidas, 1, 'as duas linhas são uma mensagem só')
  assert.ok(resultado.itens[0].confianca <= 0.4, 'confiança baixa: a Revisão pede para conferir')
})

test('"é anúncio": com a IA, ela é chamada mesmo para mensagem que o pré-filtro barraria', async () => {
  const { config, pedidos } = iaFalsa({ conteudo: JSON.stringify({ itens: [
    { indice: 0, eh_anuncio: true, categoria: 'produtos', titulo: 'Sofá para doação', preco: 0, tipo_preco: 'gratis', confianca: 0.8 },
  ] }) })
  const resultado = await processarTexto('tenho um sofá pra passar adiante', config, [], { forcarAnuncio: true })
  assert.equal(pedidos.length, 1)
  assert.equal(resultado.itens[0].titulo, 'Sofá para doação')
  assert.equal(resultado.fonte, 'ia')
})


// -----------------------------------------------------------------------------
// 7. FORMATO REAL DO iPHONE (copiado de uma exportação de verdade, com nomes trocados)
// Os avisos do WhatsApp vêm com o NOME DO GRUPO como autor e começam com o
// caractere invisível \u200e. O anexo vem como "<anexado: ...>".
// -----------------------------------------------------------------------------
const EXPORTACAO_IPHONE = [
  '[08/12/2020, 13:13:41] Grupo do Bairro: \u200eAs mensagens e ligações são protegidas com a criptografia de ponta a ponta.',
  '[08/12/2020, 13:13:41] Grupo do Bairro: \u200eUm admin criou este grupo',
  '[21/10/2026, 14:23:59] Grupo do Bairro: \u200eVocê entrou usando o link do grupo',
  '[21/10/2026, 14:23:59] Grupo do Bairro: \u200e\u200eAs mensagens temporárias foram ativadas. Todas as novas mensagens desaparecerão desta conversa 7 dias após o envio.',
  '\u200e[21/10/2026, 14:28:01] Fulano.: 🔥 TESTE IPTV GRÁTIS 🔥',
  '',
  '📺 + Canais, filmes e séries',
  '⚽ Futebol ao vivo',
  '📲 Chama no WhatsApp e teste agora! \u200e<anexado: 00000001-VIDEO-2026-10-21-14-28-01.mp4>',
].join('\n')

test('formato real do iPhone: avisos do WhatsApp ficam de fora e o anexo some do texto', () => {
  const mensagens = separarMensagens(EXPORTACAO_IPHONE)
  assert.equal(mensagens.length, 1, 'só a mensagem do Fulano conta')
  assert.ok(mensagens[0].texto.includes('Futebol ao vivo'), 'as linhas quebradas continuam juntas')
  assert.ok(!mensagens[0].texto.includes('anexado'), 'o marcador do anexo sai')
  assert.ok(!mensagens[0].texto.includes('Fulano'), 'o nome não sai daqui')
})

test('formato real do iPhone: IPTV pirata vira anúncio com alerta de item proibido', async () => {
  const resultado = await processarTexto(EXPORTACAO_IPHONE, null)
  assert.equal(resultado.resumo.mensagens_lidas, 1)
  assert.equal(resultado.itens.length, 1)
  const [iptv] = resultado.itens
  assert.match(iptv.alerta ?? '', /pirataria/)
  assert.equal(iptv.categoria, 'servicos')
  assert.equal(iptv.preco, null, '"teste grátis" não é preço grátis')
  assert.equal(iptv.titulo, 'Teste IPTV grátis + canais', 'sem emoji e sem CAIXA ALTA')
})

test('título: palavra em CAIXA ALTA fica minúscula e o título não termina em "a partir de"', () => {
  const loja = rascunhoLocal(0, '🛍️ PROMOÇÃO 🛍️ Vestidos a partir de R$ 35 Whats 81 98444-1122')
  assert.equal(loja.titulo, 'Promoção Vestidos')
  const tv = rascunhoLocal(1, '📺 TV BOX DESBLOQUEADA 📺 Todos os canais liberados')
  assert.match(tv.titulo, /^TV box desbloqueada/, 'a sigla TV continua maiúscula')
})

// Visto numa segunda exportação real (out/2026), reescrito com outras palavras
test('oferta curta: "faz camisa e caneca" e preço com "$" sem o R', () => {
  assert.equal(valeMandarParaIA('Faz camisa e caneca personalizada'), true)
  const pecas = rascunhoLocal(0, '❤️‍🔥❤️‍🔥.\n10 camisetas por $30,00')
  assert.equal(pecas.eh_anuncio, true)
  assert.equal(pecas.preco, 30)
  assert.equal(pecas.titulo, '10 camisetas')
  assert.equal(rascunhoLocal(1, 'Fazemos o vídeo da sua loja tbm ok').titulo, 'O vídeo da sua loja')
  assert.equal(valeMandarParaIA('Tá bonito em qual valor'), false, 'pergunta sem "?" continua conversa')
})

// ---------- 8. modo convites (ISAC importa o grupo) ----------
const CONVERSA_CONVITES = [
  '[21/10/2026, 14:23:59] Grupo do Bairro: ‎Você entrou usando o link do grupo',
  '[21/10/2026, 14:30:00] ~ Fulana: Vendo pipoqueira elétrica seminova R$ 165,00',
  '[21/10/2026, 14:31:00] +55 81 97777-0000: Faço frete e carreto no Cabo, preço a combinar',
  '[21/10/2026, 14:32:00] ~ Beltrano: bom dia grupo',
].join('\n')

test('modo convites: cada item volta com quem postou, e a IA não recebe o nome', async () => {
  let pedidoParaIA = ''
  const fetchOriginal = globalThis.fetch
  globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
    pedidoParaIA = init?.body ?? ''
    return new Response('erro de teste', { status: 500 }) // a IA "falha" e o motor local responde
  }) as typeof fetch
  try {
    const resultado = await processarTexto(CONVERSA_CONVITES, { chave: 'x', modelo: 'm', urlBase: 'http://ia' }, [], { incluirAutor: true })
    const pipoqueira = resultado.itens.find((item) => /pipoqueira/i.test(item.titulo))
    const frete = resultado.itens.find((item) => /frete/i.test(item.titulo))
    assert.equal(pipoqueira?.nome_no_grupo, 'Fulana', 'o "~ " do iPhone sai do nome')
    assert.equal(pipoqueira?.telefone_do_autor, null)
    assert.equal(frete?.telefone_do_autor, '81977770000', 'autor sem nome no WhatsApp: o "nome" é o telefone')
    assert.equal(resultado.ignoradas[0].nome_no_grupo, 'Beltrano')
    assert.ok(pedidoParaIA.length > 0, 'a IA foi chamada')
    assert.ok(!/Fulana|Beltrano|97777/.test(pedidoParaIA), 'nome e telefone do autor não vão para a IA')
  } finally {
    globalThis.fetch = fetchOriginal
  }
})

test('sem o modo convites, o nome de quem postou não aparece em lugar nenhum', async () => {
  const resultado = await processarTexto(CONVERSA_CONVITES, null)
  assert.ok(!/Fulana|Beltrano/.test(JSON.stringify(resultado)))
  assert.ok(resultado.itens.every((item) => !('nome_no_grupo' in item)))
})

// -----------------------------------------------------------------------------
// CONVERSAS DO IPHONE E AVISO DE "IA INDISPONÍVEL"
// -----------------------------------------------------------------------------
test('iPhone: quebra de linha especial (U+2028) não some com a mensagem', () => {
  const texto = '[22/10/2026, 17:43:20] Loja: Torta de frango R$ 19 Entrego em Gaibu\n[22/10/2026, 17:44:00] Ana: oi'
  const mensagens = separarMensagens(texto)
  assert.equal(mensagens.length, 2)
  assert.match(mensagens[0].texto, /Torta de frango R\$ 19\nEntrego em Gaibu/)
})

test('conversa sem nada para a IA (só fotos) não diz que a IA caiu', async () => {
  const { config } = iaFalsa({})
  const texto = '[22/10/2026, 17:40:03] Loja:\n‎[22/10/2026, 17:42:59] Loja: ‎<anexado: 0001-PHOTO.jpg>'
  const resultado = await processarTexto(texto, config)
  assert.equal(resultado.resumo.mensagens_lidas, 0)
  assert.equal(resultado.fonte, 'ia')
  assert.equal(resultado.motivo_local, null)
})

test('quando a IA falha, a resposta diz o porquê com um código curto', async () => {
  const { config } = iaFalsa({ status: 401 })
  const resultado = await processarTexto('Vendo fogão 4 bocas 250 reais, zap 81 99999-0000', config)
  assert.equal(resultado.fonte, 'local')
  assert.equal(resultado.motivo_local, 'http_401')
})

test('"imagem ocultada" no fim da mensagem não vai para o anúncio', () => {
  const [mensagem] = separarMensagens('Kit festa 12 brigadeiros, bolo de 2kg 200,00 imagem ocultada')
  assert.equal(mensagem.texto, 'Kit festa 12 brigadeiros, bolo de 2kg 200,00')
})
