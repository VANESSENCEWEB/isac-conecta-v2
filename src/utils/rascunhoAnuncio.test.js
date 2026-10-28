import assert from 'node:assert/strict'
import test from 'node:test'
import {
  chavesSemRepetidos,
  manterSo,
  precisaEscolher,
  alertaParaGuardar,
  atualizarRascunho,
  descartarRascunho,
  errosDoRascunho,
  idsDosGrupos,
  lerPreco,
  mascararWhatsapp,
  montarLinhaAnuncio,
  montarRascunhos,
  whatsappDaConta,
  resumoDaRevisao,
  rascunhosProntos,
  textoDoPreco,
  textoOriginalParaGuardar,
} from './rascunhoAnuncio.js'

const ITEM = {
  indice: 3,
  categoria: 'produtos',
  titulo: 'Fogão 4 bocas seminovo',
  descricao: 'Fogão seminovo.',
  preco: 250,
  tipo_preco: 'valor',
  whatsapp: '81999001001',
  bairro: 'Vila Social',
  alerta: null,
  confianca: 0.94,
  texto_original: 'Vendo fogão 4 bocas seminovo 250',
}

test('lê preço, grátis e a combinar', () => {
  assert.deepEqual(lerPreco('250'), { preco: 250, tipoPreco: 'valor' })
  assert.deepEqual(lerPreco('R$ 1.250,50'), { preco: 1250.5, tipoPreco: 'valor' })
  assert.deepEqual(lerPreco('0'), { preco: 0, tipoPreco: 'gratis' })
  assert.deepEqual(lerPreco('grátis'), { preco: 0, tipoPreco: 'gratis' })
  assert.deepEqual(lerPreco(''), { preco: null, tipoPreco: 'a_combinar' })
  assert.deepEqual(lerPreco('', 'salario'), { preco: null, tipoPreco: 'salario' })
  assert.deepEqual(lerPreco('150', 'diaria'), { preco: 150, tipoPreco: 'diaria' })
  assert.equal(lerPreco('abc').erro.includes('A combinar'), true)
})

test('mostra o preço em português', () => {
  const valor = textoDoPreco('250', 'valor')
  assert.equal(valor.includes('R$'), true)
  assert.equal(valor.includes('250'), true)
  assert.equal(textoDoPreco('', 'a_combinar'), 'A combinar')
  assert.equal(textoDoPreco('0', 'valor'), 'Grátis')
  assert.equal(textoDoPreco('150', 'diaria').includes('diária'), true)
})

test('monta rascunho editável e esconde categoria desconhecida', () => {
  const [rascunho] = montarRascunhos([{ ...ITEM, categoria: 'foguete', bairro: null, alerta: 'Pede Pix' }], 'Charneca')
  assert.equal(rascunho.categoria, '')
  assert.equal(rascunho.bairro, 'Charneca')
  assert.equal(rascunho.alerta, 'Pede Pix')
  assert.equal(rascunho.precoTexto, '250')
  assert.equal(rascunho.chave, '3-0')
})

test('editar e descartar não mudam a lista antiga', () => {
  const lista = montarRascunhos([ITEM, { ...ITEM, indice: 4, titulo: 'Bolo' }])
  const editada = atualizarRascunho(lista, lista[0].chave, 'titulo', 'Fogão novo')
  assert.equal(lista[0].titulo, 'Fogão 4 bocas seminovo')
  assert.equal(editada[0].titulo, 'Fogão novo')
  assert.equal(descartarRascunho(lista, lista[0].chave).length, 1)
  assert.equal(atualizarRascunho(lista, lista[0].chave, 'whatsapp', '(81) 98888-7766')[0].whatsapp, '81988887766')
})

test('exige título, categoria, WhatsApp e bairro', () => {
  const [rascunho] = montarRascunhos([{ titulo: 'Oi', categoria: null, whatsapp: null, bairro: null }])
  const campos = errosDoRascunho(rascunho).map((erro) => erro.campo)
  assert.deepEqual(campos, ['titulo', 'categoria', 'whatsapp', 'bairro'])
  assert.equal(rascunhosProntos([{ ...montarRascunhos([ITEM])[0], fotos: [{ chave: 'f1' }] }]), true)
  assert.equal(rascunhosProntos([montarRascunhos([ITEM])[0]]), false, 'produto sem foto não está pronto (D19)')
  assert.equal(rascunhosProntos([montarRascunhos([{ ...ITEM, categoria: 'servicos' }])[0]]), true, 'serviço pode ir sem foto')
  assert.equal(rascunhosProntos([]), false)
})

test('resumo conta repetidos e alertas', () => {
  const lista = montarRascunhos([
    { ...ITEM, grupo_duplicado: 'g1', alerta: 'Golpe' },
    { ...ITEM, indice: 4, grupo_duplicado: 'g1', repetido_na_conversa: true },
    { ...ITEM, indice: 5, categoria: 'servicos', titulo: 'Bolo de pote' },
  ])
  assert.deepEqual(resumoDaRevisao(lista), { total: 3, repetidos: 2, alertas: 1 })
})

test('grupo repetido ganha um uuid só, e a linha nasce pendente', () => {
  const lista = montarRascunhos([
    { ...ITEM, grupo_duplicado: 'g1' },
    { ...ITEM, indice: 4, grupo_duplicado: 'g1' },
    { ...ITEM, indice: 5, grupo_duplicado: 'sozinho' },
  ])
  let n = 0
  const ids = idsDosGrupos(lista, () => `id-${n++}`)
  assert.equal(ids.get('g1'), 'id-0')
  assert.equal(ids.has('sozinho'), false)

  const linha = montarLinhaAnuncio({
    rascunho: lista[0],
    autorId: 'autor',
    categoriaId: 1,
    origem: 'importado',
    grupoId: ids.get('g1'),
  })
  assert.equal(linha.status, 'pendente')
  assert.equal(linha.origem, 'importado')
  assert.equal(linha.preco, 250)
  assert.equal(linha.tipo_preco, 'valor')
  assert.equal(linha.grupo_duplicado, 'id-0')
  assert.equal(linha.categoria_id, 1)
})

test('a combinar vai sem preço, e o texto original cabe no banco', () => {
  const [rascunho] = montarRascunhos([{ ...ITEM, preco: null, tipo_preco: 'a_combinar' }])
  const linha = montarLinhaAnuncio({
    rascunho,
    autorId: 'autor',
    categoriaId: 2,
    origem: 'colado',
    grupoId: null,
  })
  assert.equal(linha.preco, null)
  assert.equal(linha.tipo_preco, 'a_combinar')
  assert.equal(textoOriginalParaGuardar('', 'a'.repeat(5000), 'Título').length, 4000)
  assert.equal(textoOriginalParaGuardar('mensagem da pessoa', 'conversa inteira', 'Título'), 'mensagem da pessoa')
  assert.equal(alertaParaGuardar('  golpe  '), 'golpe')
  assert.equal(alertaParaGuardar(''), '')
  assert.equal(alertaParaGuardar('x'.repeat(400)).length, 300)
})

test('mascara o WhatsApp na revisão', () => {
  const mascara = mascararWhatsapp('81999001001')
  assert.equal(mascara.includes('81'), true)
  assert.equal(mascara.includes('••••'), true)
  assert.equal(mascara.includes('1001'), false)
})

test('morador: o WhatsApp vem da conta e não muda na revisão (D16)', () => {
  assert.equal(whatsappDaConta('81999990000'), '5581999990000')
  assert.equal(whatsappDaConta('123'), '')
  const [rascunho] = montarRascunhos([{ ...ITEM, whatsapp: '81988887777' }], '', whatsappDaConta('81999990000'))
  assert.equal(rascunho.whatsapp, '5581999990000', 'o número de outra pessoa na mensagem é ignorado')
  assert.equal(rascunho.whatsappTravado, true)
  const [depois] = atualizarRascunho([rascunho], rascunho.chave, 'whatsapp', '81911112222')
  assert.equal(depois.whatsapp, '5581999990000')
})

test('máscara do WhatsApp tira o 55 do Brasil antes do DDD', () => {
  assert.equal(mascararWhatsapp('5581999001001'), '(81) 9 9900-••••')
  assert.equal(mascararWhatsapp('81999001001'), '(81) 9 9900-••••')
})

test('escolher: pergunta a partir de 4 anúncios e guarda só os marcados', () => {
  const lista = ['a', 'b', 'c', 'd', 'e'].map((chave) => ({ chave }))
  assert.equal(precisaEscolher(lista.slice(0, 3)), false)
  assert.equal(precisaEscolher(lista), true)
  assert.deepEqual(manterSo(lista, ['d', 'b']).map((r) => r.chave), ['b', 'd'])
  assert.deepEqual(manterSo(lista, new Set()), [])
  assert.equal(lista.length, 5, 'a lista antiga não muda')
})

test('escolher: "um de cada" tira as cópias da mesma mensagem', () => {
  const lista = [
    { chave: '1', grupo: 'g1' },
    { chave: '2', grupo: 'g1' },
    { chave: '3', grupo: '' },
    { chave: '4', grupo: 'g2' },
    { chave: '5', grupo: 'g2' },
  ]
  assert.deepEqual(chavesSemRepetidos(lista), ['1', '3', '4'])
})
