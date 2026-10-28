import { categorias } from '../dados/categorias.js'

// As seis categorias de verdade. "Todos" é só o filtro da vitrine.
export const CATEGORIAS_DO_ANUNCIO = categorias.filter((categoria) => categoria.id !== 'todos')

const TIPOS_DE_PRECO = ['valor', 'a_combinar', 'gratis', 'diaria', 'salario']
const LIMITE_TITULO = 80
const LIMITE_DESCRICAO = 1000
const LIMITE_TEXTO_ORIGINAL = 4000
const LIMITE_ALERTA = 300
const LIMITE_BAIRRO = 60

// Lê o preço que a pessoa digitou e devolve o par que o banco aceita.
// Recebe o texto do campo e o tipo que a IA tinha sugerido.
// Devolve { preco, tipoPreco } ou { erro } quando o texto não é um preço.
export function lerPreco(texto, tipoAtual = 'a_combinar') {
  const tipoBase = TIPOS_DE_PRECO.includes(tipoAtual) ? tipoAtual : 'a_combinar'
  const limpo = String(texto ?? '').trim().toLowerCase()

  if (!limpo || limpo === 'a combinar' || limpo === 'combinar') {
    if (tipoBase === 'salario') {
      return { preco: null, tipoPreco: 'salario' }
    }
    return { preco: null, tipoPreco: 'a_combinar' }
  }

  if (limpo === 'grátis' || limpo === 'gratis' || limpo === 'doação' || limpo === 'doacao') {
    return { preco: 0, tipoPreco: 'gratis' }
  }

  const numero = numeroDoPreco(limpo)

  if (numero == null) {
    return { erro: 'Use um valor, 0 para grátis, ou deixe em branco para "A combinar".' }
  }

  if (numero === 0) {
    return { preco: 0, tipoPreco: 'gratis' }
  }

  if (numero > 99999999.99) {
    return { erro: 'Esse preço passou do limite. Confira os números.' }
  }

  if (tipoBase === 'diaria' || tipoBase === 'salario') {
    return { preco: numero, tipoPreco: tipoBase }
  }

  return { preco: numero, tipoPreco: 'valor' }
}

// Converte "R$ 1.250,50" ou "250" em número.
// Recebe o texto já sem espaços nas pontas.
// Devolve o número com duas casas, ou null se não for um preço.
function numeroDoPreco(texto) {
  let limpo = texto.replace(/r\$/g, '').replace(/\s/g, '')

  if (!limpo) {
    return null
  }

  if (limpo.includes(',')) {
    limpo = limpo.replace(/\./g, '').replace(',', '.')
  }

  if (!/^\d+(\.\d+)?$/.test(limpo)) {
    return null
  }

  const valor = Number(limpo)

  if (!Number.isFinite(valor) || valor < 0) {
    return null
  }

  return Math.round(valor * 100) / 100
}

// Monta o texto do preço para mostrar no card.
// Recebe o que está no campo e o tipo sugerido.
// Devolve "R$ 250", "Grátis", "A combinar", "R$ 150 / diária"...
export function textoDoPreco(precoTexto, tipoPreco) {
  const lido = lerPreco(precoTexto, tipoPreco)

  if (lido.erro) {
    return String(precoTexto || '').trim() || 'A combinar'
  }

  if (lido.tipoPreco === 'gratis') {
    return 'Grátis'
  }

  if (lido.preco == null && lido.tipoPreco === 'salario') {
    return 'Salário a combinar'
  }

  if (lido.preco == null) {
    return 'A combinar'
  }

  const valor = lido.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  if (lido.tipoPreco === 'diaria') {
    return `${valor} / diária`
  }

  if (lido.tipoPreco === 'salario') {
    return valor
  }

  return valor
}

// Valor inicial do campo de preço, a partir do que a IA devolveu.
// Recebe o item da resposta (preco e tipo_preco).
// Devolve o texto do campo. Vazio significa "A combinar".
export function textoInicialDoPreco(item) {
  if (item?.tipo_preco === 'gratis' || item?.preco === 0) {
    return '0'
  }

  if (item?.preco == null || item?.preco === '') {
    return ''
  }

  return String(item.preco).replace('.', ',')
}

// Esconde o fim do WhatsApp na revisão, para a tela não ficar com o número inteiro à mostra.
// Recebe só dígitos.
// Devolve "(81) 9 ••••-1001", ou vazio se o número for curto demais.
export function mascararWhatsapp(digitos) {
  let numero = String(digitos || '').replace(/\D/g, '')

  // O banco guarda com o 55 do Brasil na frente ("5581999990000"). Na tela, o 55 sai,
  // senão ele seria lido como DDD.
  if ((numero.length === 12 || numero.length === 13) && numero.startsWith('55')) {
    numero = numero.slice(2)
  }

  if (numero.length < 8) {
    return ''
  }

  const temDdd = numero.length >= 10
  const ddd = temDdd ? numero.slice(0, 2) : ''
  const miolo = numero.slice(temDdd ? 2 : 0, -4)
  const comeco = miolo.length > 4 ? `${miolo.slice(0, 1)} ${miolo.slice(1)}` : miolo
  const corpo = `${comeco}-••••`

  return ddd ? `(${ddd}) ${corpo}` : corpo
}

// Monta o WhatsApp do anúncio a partir do telefone da conta (D16).
// Recebe o telefone salvo na conta, só números, com DDD (ex.: "81999990000").
// Devolve "5581999990000" (com o 55 do Brasil, como o banco guarda), ou vazio.
export function whatsappDaConta(telefone) {
  const digitos = String(telefone || '').replace(/\D/g, '')
  return digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : ''
}

// Transforma os itens da IA em rascunhos que a revisão consegue editar.
// Recebe a lista de itens, o bairro da conta (usado quando a IA não achou bairro)
// e o WhatsApp da conta. Quando ele vem, todos os cards usam esse número e o campo
// fica travado: o morador só publica com o número dele (D16; o banco também garante).
// Devolve uma lista nova. Não muda a resposta da IA.
export function montarRascunhos(itens, bairroDaConta = '', whatsappTravado = '') {
  return (itens || []).map((item, indice) => ({
    chave: `${item?.indice ?? 'n'}-${indice}`,
    titulo: String(item?.titulo || '').slice(0, LIMITE_TITULO),
    categoria: CATEGORIAS_DO_ANUNCIO.some((categoria) => categoria.id === item?.categoria) ? item.categoria : '',
    precoTexto: textoInicialDoPreco(item),
    tipoPreco: TIPOS_DE_PRECO.includes(item?.tipo_preco) ? item.tipo_preco : 'a_combinar',
    descricao: String(item?.descricao || '').slice(0, LIMITE_DESCRICAO),
    whatsapp: whatsappTravado || String(item?.whatsapp || '').replace(/\D/g, '').slice(0, 13),
    whatsappTravado: Boolean(whatsappTravado),
    bairro: String(item?.bairro || bairroDaConta || '').slice(0, LIMITE_BAIRRO),
    alerta: String(item?.alerta || '').slice(0, LIMITE_ALERTA),
    textoOriginal: String(item?.texto_original || '').slice(0, LIMITE_TEXTO_ORIGINAL),
    confianca: typeof item?.confianca === 'number' ? item.confianca : 1,
    repetido: Boolean(item?.repetido_na_conversa),
    jaPublicado: Boolean(item?.ja_publicado_id),
    incluidoManual: Boolean(item?.incluido_manual),
    grupo: item?.grupo_duplicado ? String(item.grupo_duplicado) : '',
    fotos: [], // as fotos otimizadas que a pessoa escolher na Revisão
  }))
}

// Troca um campo de um rascunho e devolve a lista nova.
// Recebe a lista, a chave do card, o nome do campo e o valor novo.
// Devolve a lista com aquele card atualizado.
export function atualizarRascunho(rascunhos, chave, campo, valor) {
  return rascunhos.map((rascunho) => {
    if (rascunho.chave !== chave) {
      return rascunho
    }

    if (campo === 'whatsapp' && rascunho.whatsappTravado) {
      return rascunho // o número da conta não muda pela revisão
    }

    if (campo === 'whatsapp') {
      return { ...rascunho, whatsapp: String(valor || '').replace(/\D/g, '').slice(0, 13) }
    }

    if (campo === 'titulo') {
      return { ...rascunho, titulo: String(valor || '').slice(0, LIMITE_TITULO) }
    }

    if (campo === 'descricao') {
      return { ...rascunho, descricao: String(valor || '').slice(0, LIMITE_DESCRICAO) }
    }

    if (campo === 'bairro') {
      return { ...rascunho, bairro: String(valor || '').slice(0, LIMITE_BAIRRO) }
    }

    return { ...rascunho, [campo]: valor }
  })
}

// Tira um card da lista.
// Recebe a lista e a chave.
// Devolve a lista sem aquele card.
export function descartarRascunho(rascunhos, chave) {
  return rascunhos.filter((rascunho) => rascunho.chave !== chave)
}

// Confere um card antes de enviar.
// Recebe o rascunho da revisão.
// Devolve a lista de erros { campo, mensagem }. Lista vazia significa que pode enviar.
// D19: produtos e imóveis só vão ao ar com pelo menos 1 foto.
// Recebe o slug da categoria.
// Devolve true quando a foto é obrigatória.
export function precisaDeFoto(categoria) {
  return categoria === 'produtos' || categoria === 'imoveis'
}

export function errosDoRascunho(rascunho) {
  const erros = []
  const titulo = String(rascunho.titulo || '').trim()

  if (titulo.length < 3) {
    erros.push({ campo: 'titulo', mensagem: 'O título precisa ter pelo menos 3 caracteres.' })
  }

  if (!rascunho.categoria) {
    erros.push({ campo: 'categoria', mensagem: 'Escolha a categoria.' })
  }

  const preco = lerPreco(rascunho.precoTexto, rascunho.tipoPreco)

  if (preco.erro) {
    erros.push({ campo: 'preco', mensagem: preco.erro })
  }

  const whatsapp = String(rascunho.whatsapp || '').replace(/\D/g, '')

  if (whatsapp.length < 10 || whatsapp.length > 13) {
    erros.push({ campo: 'whatsapp', mensagem: 'Informe o WhatsApp com DDD, só números.' })
  }

  const bairro = String(rascunho.bairro || '').trim()

  if (bairro.length < 2) {
    erros.push({ campo: 'bairro', mensagem: 'Informe o bairro.' })
  }

  if (precisaDeFoto(rascunho.categoria) && !(rascunho.fotos || []).length) {
    erros.push({ campo: 'fotos', mensagem: 'Produtos e imóveis precisam de pelo menos 1 foto.' })
  }

  return erros
}

// Junta os erros de todos os cards.
// Recebe a lista de rascunhos.
// Devolve true quando todos podem ir para a moderação.
export function rascunhosProntos(rascunhos) {
  return rascunhos.length > 0 && rascunhos.every((rascunho) => errosDoRascunho(rascunho).length === 0)
}

// Conta o que a revisão mostra nos selos do topo.
// Recebe a lista de rascunhos.
// Devolve { total, repetidos, alertas }.
export function resumoDaRevisao(rascunhos) {
  const grupos = new Map()

  for (const rascunho of rascunhos) {
    if (!rascunho.grupo) {
      continue
    }
    grupos.set(rascunho.grupo, (grupos.get(rascunho.grupo) || 0) + 1)
  }

  const repetidos = rascunhos.filter((rascunho) => {
    return rascunho.repetido || (rascunho.grupo && grupos.get(rascunho.grupo) > 1)
  }).length

  const alertas = rascunhos.filter((rascunho) => rascunho.alerta).length

  return { total: rascunhos.length, repetidos, alertas }
}

// Acha o nome da categoria para mostrar no card.
// Recebe o id (produtos, servicos...).
// Devolve o nome, ou "Sem categoria" se ainda não escolheu.
export function nomeDaCategoria(id) {
  const categoria = CATEGORIAS_DO_ANUNCIO.find((item) => item.id === id)
  return categoria ? categoria.nome : 'Sem categoria'
}

// Um uuid por grupo repetido. Grupo com um card só não precisa de id.
// Recebe os rascunhos e, nos testes, uma função que inventa o id.
// Devolve um Map do grupo da IA para o uuid que vai no banco.
export function idsDosGrupos(rascunhos, gerarId = () => crypto.randomUUID()) {
  const contagem = new Map()

  for (const rascunho of rascunhos) {
    if (!rascunho.grupo) {
      continue
    }
    contagem.set(rascunho.grupo, (contagem.get(rascunho.grupo) || 0) + 1)
  }

  const ids = new Map()

  for (const [grupo, quantidade] of contagem) {
    if (quantidade > 1) {
      ids.set(grupo, gerarId())
    }
  }

  return ids
}

// Monta a linha da tabela anuncios.
// Recebe o rascunho já com preço lido, o id de quem publica, o id da categoria,
// a origem (colado ou importado) e o uuid do grupo, se houver.
// Devolve o objeto do insert. O status nasce pendente.
export function montarLinhaAnuncio({ rascunho, autorId, categoriaId, origem, grupoId }) {
  const preco = lerPreco(rascunho.precoTexto, rascunho.tipoPreco)

  return {
    autor_id: autorId,
    categoria_id: categoriaId,
    titulo: String(rascunho.titulo || '').trim(),
    descricao: String(rascunho.descricao || '').trim(),
    preco: preco.preco ?? null,
    tipo_preco: preco.tipoPreco || 'a_combinar',
    whatsapp: String(rascunho.whatsapp || '').replace(/\D/g, ''),
    bairro: String(rascunho.bairro || '').trim(),
    origem: origem === 'importado' ? 'importado' : 'colado',
    status: 'pendente',
    grupo_duplicado: grupoId || null,
  }
}

// Escolhe o texto que vai para anuncio_texto_original (limite do banco: 4.000).
// Recebe o texto daquele anúncio e, se ele vier vazio, o texto colado na entrada.
// Devolve até 4.000 caracteres. Se os dois vierem vazios, devolve o título.
export function textoOriginalParaGuardar(textoDoItem, textoColado, titulo) {
  const escolhido = String(textoDoItem || '').trim() || String(textoColado || '').trim() || String(titulo || '').trim()
  return escolhido.slice(0, LIMITE_TEXTO_ORIGINAL)
}

// Prepara o alerta para anuncio_alerta_ia.
// Recebe o texto do alerta.
// Devolve o texto com no máximo 300 caracteres, ou vazio quando não há alerta.
export function alertaParaGuardar(alerta) {
  return String(alerta || '').trim().slice(0, LIMITE_ALERTA)
}

// =============================================================================
// ESCOLHER OS ANÚNCIOS ANTES DA REVISÃO
// Quando a IA acha muitos anúncios, a pessoa pode marcar só os que ainda valem,
// e o app descarta os outros de uma vez (em vez de descartar um por um).
// =============================================================================

// A partir de quantos anúncios o app pergunta "como você quer conferir?".
export const MINIMO_PARA_ESCOLHER = 4

// Diz se vale perguntar antes de abrir a revisão.
// Recebe a lista de rascunhos.
// Devolve true quando há MINIMO_PARA_ESCOLHER anúncios ou mais.
export function precisaEscolher(rascunhos) {
  return (rascunhos || []).length >= MINIMO_PARA_ESCOLHER
}

// Guarda só os anúncios marcados (os outros são descartados).
// Recebe a lista e as chaves marcadas (lista ou Set).
// Devolve a lista nova, na mesma ordem. Não muda a lista antiga.
export function manterSo(rascunhos, chaves) {
  const marcadas = new Set(chaves)
  return (rascunhos || []).filter((rascunho) => marcadas.has(rascunho.chave))
}

// As chaves de "um de cada": quando a mesma mensagem apareceu várias vezes
// (mesmo grupo da IA), fica só a primeira.
// Recebe a lista de rascunhos.
// Devolve a lista de chaves.
export function chavesSemRepetidos(rascunhos) {
  const gruposVistos = new Set()
  const chaves = []

  for (const rascunho of rascunhos || []) {
    if (rascunho.grupo) {
      if (gruposVistos.has(rascunho.grupo)) {
        continue
      }
      gruposVistos.add(rascunho.grupo)
    }
    chaves.push(rascunho.chave)
  }

  return chaves
}
