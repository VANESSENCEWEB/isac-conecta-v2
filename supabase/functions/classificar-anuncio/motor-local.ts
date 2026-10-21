// =============================================================================
// MOTOR LOCAL (sem IA)
// Regras simples, com expressões regulares, que fazem 3 trabalhos:
//
//   1. PRÉ-FILTRO: decide quais mensagens valem a pena mandar para a IA.
//      Conversa comum ("bom dia, grupo!") nem sai do servidor: economiza e protege dados.
//   2. PLANO B: se a IA falhar ou a chave acabar, monta o rascunho sozinho.
//      A tela de Revisão continua funcionando no dia da apresentação.
//   3. ALERTAS: procura sinais de golpe e itens proibidos. Isso roda SEMPRE,
//      mesmo com a IA, porque não dá para confiar só nela.
//
// Tudo aqui é "chute com regras": a pessoa sempre revisa antes de publicar (RN05).
// =============================================================================

export type Categoria = 'produtos' | 'servicos' | 'imoveis' | 'vagas' | 'eventos' | 'comunitario'
export type TipoPreco = 'valor' | 'a_combinar' | 'gratis' | 'diaria' | 'salario'

// O rascunho de anúncio (igual ao que a IA devolve, ver prompt.ts)
export type Rascunho = {
  indice: number
  eh_anuncio: boolean
  categoria: Categoria | null
  titulo: string
  descricao: string
  preco: number | null
  tipo_preco: TipoPreco
  whatsapp: string | null
  bairro: string | null
  alerta: string | null
  confianca: number
}


// -----------------------------------------------------------------------------
// AJUDANTES DE TEXTO
// -----------------------------------------------------------------------------

// Tira acentos e deixa minúsculo, para comparar ("Fogão" vira "fogao").
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

// Testa se alguma das palavras aparece no texto (sem ligar para acento e maiúscula).
function temAlguma(texto: string, palavras: RegExp): boolean {
  return palavras.test(normalizar(texto))
}


// -----------------------------------------------------------------------------
// TELEFONE / WHATSAPP
// Aceita: 81 9 9999-0000, (81) 99999-0000, +55 81 99999-0000, 99999-0000, 9999-0000
// -----------------------------------------------------------------------------
const TELEFONE = /(?:\+?55[\s.-]?)?(?:\(?\d{2}\)?[\s.-]?)?9?[\s.-]?\d{4}[\s.-]?\d{4}\b/g

// Deixa só os dígitos e acerta o formato: com DDD, sem o 55. Sem DDD, assume 81.
// Devolve null se não der um número válido (10 ou 11 dígitos).
export function normalizarTelefone(bruto: string | null | undefined): string | null {
  if (!bruto) return null
  let digitos = String(bruto).replace(/\D/g, '')
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) digitos = digitos.slice(2)
  if (digitos.length === 8 || digitos.length === 9) digitos = '81' + digitos
  return digitos.length === 10 || digitos.length === 11 ? digitos : null
}

// Acha o primeiro telefone válido no texto.
export function extrairWhatsapp(texto: string): string | null {
  for (const achado of texto.match(TELEFONE) || []) {
    const numero = normalizarTelefone(achado)
    if (numero) return numero
  }
  return null
}

// Apaga os telefones do texto (para o número não ser confundido com preço).
function semTelefones(texto: string): string {
  return texto.replace(TELEFONE, (achado) => (normalizarTelefone(achado) ? ' ' : achado))
}


// -----------------------------------------------------------------------------
// PREÇO
// -----------------------------------------------------------------------------
const PALAVRAS_GRATIS = /\b(gratis|gratuito|gratuita|de graca|doacao|doa-se|doo|0800|entrada franca|sem custo)\b/
const PALAVRAS_DIARIA = /(\bdiaria\b|\/\s?dia\b|\bpor dia\b|\bo dia\b)/
// Números seguidos destas palavras não são preço ("4 bocas", "2 quartos", "26 aro").
const NAO_E_PRECO = /^\s*(bocas?|quartos?|anos?|meses|kg|g\b|km|m2|m²|metros?|cm|pecas?|unidades?|portas?|lugares?|pessoas?|horas?|h\b|hs\b|x\b|gb|polegadas?|º|°|%)/

// Lê "1.250,50" ou "250" ou "250,00" como número.
function lerNumero(bruto: string): number {
  return Number(bruto.replace(/\./g, '').replace(',', '.'))
}

// Acha o preço. Devolve { preco, tipo_preco }.
export function extrairPreco(texto: string, categoria: Categoria | null): { preco: number | null; tipo_preco: TipoPreco } {
  const limpo = normalizar(semTelefones(texto))
  const ehDiaria = PALAVRAS_DIARIA.test(limpo)
  const tipoComValor: TipoPreco = ehDiaria ? 'diaria' : categoria === 'vagas' ? 'salario' : 'valor'

  // "orçamento grátis" ou "visita grátis" é sobre o orçamento, não sobre o preço
  // ("teste grátis" e "amostra grátis" também: o serviço em si é pago)
  const semOrcamentoGratis = limpo.replace(/\b(orcamento|visita|avaliacao|frete|entrega|teste|amostra|degustacao)\s+(\S+\s+){0,2}?(gratis|gratuit[oa]|sem compromisso)/g, ' ')
  if (PALAVRAS_GRATIS.test(semOrcamentoGratis)) return { preco: 0, tipo_preco: 'gratis' }


  // 1º: valor com "R$" antes ou "reais/conto/pila" depois (mais confiável)
  const comMoeda = limpo.match(/r?\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?|(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?\s*(reais|real|conto|contos|pila|mil)\b/)
  if (comMoeda) {
    const inteiro = comMoeda[1] || comMoeda[3]
    const centavos = comMoeda[2] || comMoeda[4]
    let valor = lerNumero(inteiro + (centavos ? ',' + centavos : ''))
    if (comMoeda[5] === 'mil') valor *= 1000
    return { preco: valor, tipo_preco: tipoComValor }
  }

  // 2º: número solto, que não seja "4 bocas", "2 quartos"...
  for (const achado of limpo.matchAll(/(?<![\d/:])(\d{1,3}(?:\.\d{3})+|\d{2,6})(?:,(\d{2}))?(?![\d/:])/g)) {
    const depois = limpo.slice((achado.index ?? 0) + achado[0].length)
    if (NAO_E_PRECO.test(depois)) continue
    const numero = lerNumero(achado[1])
    if (!achado[2] && /^\d{4}$/.test(achado[1]) && numero >= 1980 && numero <= 2035) continue // é ano ("CG 2015")
    return { preco: lerNumero(achado[1] + (achado[2] ? ',' + achado[2] : '')), tipo_preco: tipoComValor }
  }

  // Sem número: vaga sem salário = "Salário a combinar" (RN03)
  if (categoria === 'vagas') return { preco: null, tipo_preco: 'salario' }

  // Sem número nenhum (com ou sem "a combinar" escrito): "A combinar" (RN03)
  return { preco: null, tipo_preco: 'a_combinar' }
}


// -----------------------------------------------------------------------------
// CATEGORIA (a ordem importa: a primeira regra que bater vence)
// -----------------------------------------------------------------------------
const REGRAS_DE_CATEGORIA: [Categoria, RegExp][] = [
  ['vagas',       /\b(vaga|vagas|contrata|contratamos|contrata-se|precisa-se|emprego|carteira assinada|clt|curriculo|auxiliar de|atendente|ajudante de)\b/],
  ['imoveis',     /\b(alugo|aluga-se|aluguel|vendo casa|casa para|apartamento|apto|kitnet|kitinete|quitinete|quarto mobiliado|terreno|lote|imovel|flat)\b/],
  ['comunitario', /\b(mutirao|campanha|voluntari[oa]s?|arrecadacao|doacao de sangue|achados|perdeu-se|desaparecid[oa]|reuniao da associacao|associacao de moradores)\b/],
  ['eventos',     /\b(feira|festa|evento|show|bazar|quermesse|encontro|inscricoes|inscricao|torneio|campeonato|culto|missa|palestra|oficina)\b/],
  // Comida feita em casa é produto ("faço bolo"), mesmo com o verbo "faço"
  ['produtos',    /\b(bolo|bolos|salgado|salgados|doces|docinhos|brigadeiro|coxinha|marmita|quentinha|pastel|torta|pao|paes|acai|cesta|empada|pudim|geladinho|dindin|sacole)\b/],
  ['servicos',    /\b(conserto|consertos|faco|faz|fazem|fazemos|personaliz\w*|servico|servicos|aula|aulas|reforco|manicure|pedicure|cabeleireir[oa]|diarista|faxina|frete|fretes|carreto|baba|pedreiro|eletricista|encanador|instalacao|instalo|pintor|pintura|costura|costureira|lavagem|mecanico|marido de aluguel|design|fotografo|personal|iptv|streaming|assinatura|internet|wi-?fi)\b/],
  ['produtos',    /\b(vendo|vende-se|vende|venda|troco|novo|nova|seminovo|seminova|usado|usada|lacrado|promocao|disponivel|doacao|doando|doo|doa-se|bicicleta|celular|geladeira|fogao|sofa|cama|mesa|guarda-roupa|tv|televisao|roupas?|sapatos?|tenis|sandalias?|calcinhas?|cuecas?|lingerie|pijamas?|camisas?|camisetas?|blusas?|vestidos?|bermudas?|shorts?|calcas?|bolsas?|perfumes?|canecas?|pipoqueira)\b/],
]

export function adivinharCategoria(texto: string): Categoria | null {
  const limpo = normalizar(texto)
  for (const [categoria, regra] of REGRAS_DE_CATEGORIA) {
    if (regra.test(limpo)) return categoria
  }
  return null
}


// -----------------------------------------------------------------------------
// É ANÚNCIO? (pré-filtro)
// Conta "sinais de oferta". Perguntas e pedidos ("alguém conserta?", "procuro")
// não são anúncio: são pessoas procurando, não oferecendo.
// -----------------------------------------------------------------------------
const PEDIDO_OU_PERGUNTA = /^(alguem|alguém|quem|onde|procuro|procura-se|preciso de|precisando de|sabe(m)? de|tem alguem|indicacao|indica)\b|\?\s*$/
const VERBOS_DE_OFERTA = /\b(vendo|vende-se|vende|faco|faz|fazem|fazemos|personaliz\w*|alugo|aluga-se|ofereco|oferecemos|troco|doo|doa-se|doacao|doando|conserto|atendo|entrego|faco entrega|contrata|contratamos|precisa-se|disponivel|encomenda|encomendas|promocao|participe|venha|convidamos|traga|precisamos de voluntari)/

export function pontuarComoAnuncio(texto: string): number {
  const limpo = normalizar(texto.trim())
  if (limpo.length < 8) return 0
  if (PEDIDO_OU_PERGUNTA.test(limpo)) return 0

  const categoria = adivinharCategoria(texto)
  let pontos = 0
  if (VERBOS_DE_OFERTA.test(limpo)) pontos += 2
  if (extrairWhatsapp(texto)) pontos += 1
  if (/\$\s*\d|\d+\s*(reais|conto)/.test(limpo)) pontos += 1 // \"R$ 20\" ou \"$20\"
  if (categoria) pontos += 1
  // Evento e ação comunitária são divulgação: viram card mesmo sem "vendo"
  if (categoria === 'eventos' || categoria === 'comunitario') pontos += 1
  // Sinal de golpe ou item proibido: vira card COM alerta, para a moderação ver (não some)
  if (procurarAlerta(texto, null)) pontos += 2
  return pontos
}

// Vale mandar para a IA? (generoso: na dúvida, manda, e a IA decide)
export function valeMandarParaIA(texto: string): boolean {
  return pontuarComoAnuncio(texto) >= 1
}

// O motor local considera anúncio? (mais exigente, porque não tem a IA para conferir)
export function ehAnuncioPeloMotorLocal(texto: string): boolean {
  return pontuarComoAnuncio(texto) >= 2
}


// -----------------------------------------------------------------------------
// BAIRROS DO CABO (para achar o bairro citado na mensagem)
// -----------------------------------------------------------------------------
const BAIRROS = [
  'Enseada dos Corais', 'Gaibu', 'Itapuama', 'Calhetas', 'Paiva', 'Suape', 'Vila Social',
  'Centro do Cabo', 'Charneca', 'Ponte dos Carvalhos', 'Pontezinha', 'Cohab', 'Garapu',
  'Santo Inácio', 'Destilaria', 'Setor IV', 'Praça das Palmeiras', 'Vila Claudete', 'Mauricéia',
]

export function extrairBairro(texto: string): string | null {
  const limpo = normalizar(texto)
  return BAIRROS.find((bairro) => limpo.includes(normalizar(bairro))) ?? null
}


// -----------------------------------------------------------------------------
// ALERTAS: GOLPE E ITENS PROIBIDOS
// Devolve um texto curto para a moderação, ou null.
// -----------------------------------------------------------------------------
const SINAIS_DE_GOLPE: [RegExp, string][] = [
  [/\b(pix|pagamento|deposito|transferencia)\s*(adiantad|antecipad)|\bso\s*(no\s*)?pix\b|\bsinal\s*(via|no|pelo)\s*pix/, 'Pede pagamento adiantado'],
  [/\b(codigo|senha)\s*(de verificacao|do whats|que chegou|por sms)|\bme (passa|manda) o codigo\b/, 'Pede código ou senha'],
  [/\b(dados bancarios|numero do cartao|cvv|senha do (cartao|banco))\b/, 'Pede dados bancários'],
  [/\b(renda extra|ganhe|lucre)\b.{0,40}\b(por dia|por semana|garantid)/, 'Promessa de dinheiro fácil'],
]

const ITENS_PROIBIDOS: [RegExp, string][] = [
  [/\b(maconha|cocaina|crack|droga|drogas|lanca[- ]perfume|lolo|ecstasy|md\b|skank|haxixe)\b/, 'drogas'],
  [/\b(arma|armas|revolver|pistola|municao|garrucha|espingarda|fuzil|calibre)\b/, 'armas'],
  [/\b(rivotril|clonazepam|tarja preta|receita controlada|cytotec|misoprostol|anabolizante|sibutramina)\b/, 'remédio controlado'],
  [/\b(papagaio|sagui|mico|tucano|jabuti|canario da terra|galo de briga|animal silvestre|filhote de (macaco|papagaio))\b/, 'animal silvestre'],
  // TV pirata: lista IPTV, "gatonet", TV box desbloqueada (pirataria)
  [/\b(iptv|xtream|gatonet|gato net|tv ?box (desbloquead|liberad)\w*|canais (fechados|premium|pagos) (liberados|desbloqueados)|todos os canais (liberados|desbloqueados))/, 'pirataria (IPTV/TV pirata)'],
]

// Preços que, para estes itens, são baixos demais para ser verdade.
const PRECO_SUSPEITO: [RegExp, number][] = [
  [/\b(iphone|macbook|ipad|playstation|ps5|xbox|notebook gamer|airpods)\b/, 1500],
  [/\b(moto|carro)\b/, 2000],
]

export function procurarAlerta(texto: string, preco: number | null): string | null {
  const limpo = normalizar(texto)
  const alertas: string[] = []

  for (const [regra, motivo] of ITENS_PROIBIDOS) {
    if (regra.test(limpo)) alertas.push(`Item proibido: ${motivo}`)
  }
  for (const [regra, motivo] of SINAIS_DE_GOLPE) {
    if (regra.test(limpo)) alertas.push(motivo)
  }
  for (const [regra, limite] of PRECO_SUSPEITO) {
    if (preco !== null && preco > 0 && preco < limite && regra.test(limpo)) alertas.push('Preço muito abaixo do normal')
  }

  return alertas.length > 0 ? [...new Set(alertas)].join(' · ') : null
}


// -----------------------------------------------------------------------------
// TÍTULO
// Pega o começo da mensagem, tira o verbo ("Vendo"), o preço e o contato.
// "Vendo fogão 4 bocas seminovo 250 zap 9 9999-0101" → "Fogão 4 bocas seminovo"
// -----------------------------------------------------------------------------
const VERBO_INICIAL = /^(vendo|vende-se|vende|faco|faço|fazemos|alugo|aluga-se|ofereco|ofereço|troco|doo|doa-se|tenho|temos|estou vendendo|to vendendo|tô vendendo)\s+/i
const CORTE_DO_TITULO = /(\s+r?\$|\s+\d[\d.,]*\s*(reais|real|conto|contos|pila)\b|\s+\d[\d.,]*\s*(reais|conto|contos)?\s*(zap|whats|chama|tel|fone|contato|$)|\s+por\s+r?\$?\s?\d|\s+so\s+pix|\s+só\s+pix|\s+(zap|whats|whatsapp|chama|ligar|contato|interessad|tratar|falar com|chamar)\b|[,;!\n]|\s+-\s+)/i

// Tira emojis e símbolos decorativos (🔥 ✅ 📲) do texto.
function semEmojis(texto: string): string {
  return texto.replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u2600-\u27BF]/gu, ' ')
}

// Texto todo em MAIÚSCULAS vira "só a primeira maiúscula" (fica mais fácil de ler).
// Mantém em maiúsculas as siglas conhecidas (TV, HD, IPTV, PIX).
const SIGLAS = new Set(['TV', 'HD', 'FHD', 'IPTV', 'PIX', 'CPF', 'CNH', 'LED', 'USB', 'PS4', 'PS5'])

function suavizarMaiusculas(texto: string): string {
  // Palavra toda em maiúscula (3 letras ou mais) vira minúscula: "PROMOÇÃO" => "promoção".
  // Siglas conhecidas ficam como estão. Título quase todo em maiúscula vira todo minúsculo.
  const letras = texto.replace(/[^\p{L}]/gu, '')
  const maiusculas = letras.replace(/[^\p{Lu}]/gu, '')
  if (letras.length >= 6 && maiusculas.length / letras.length >= 0.6) texto = texto.toLowerCase()
  return texto.replace(/\p{L}{3,}/gu, (palavra) => {
    const sigla = palavra.toUpperCase()
    if (SIGLAS.has(sigla)) return sigla
    return palavra === sigla ? palavra.toLowerCase() : palavra
  })
}

// Palavras que não podem terminar um título ("Vestidos a partir de" => "Vestidos")
const SOBRA_NO_FIM = /\s+(a|o|as|os|de|da|do|das|dos|e|em|com|para|pra|por|partir|apenas|so|só|tbm|tb|ok|blz)$/i

function tirarSobraDoFim(titulo: string): string {
  let anterior = ''
  while (anterior !== titulo) {
    anterior = titulo
    titulo = titulo.replace(/[\s.,;:+-]+$/, '').replace(SOBRA_NO_FIM, '')
  }
  return titulo
}

export function montarTitulo(texto: string): string {
  let titulo = semEmojis(semTelefones(texto)).replace(/\s+/g, ' ').trim()
  titulo = titulo.replace(/^[^\p{L}\p{N}]+/u, '') // sobra de emoji no começo (". 10 peças")
  titulo = titulo.replace(VERBO_INICIAL, '')
  const corte = titulo.search(CORTE_DO_TITULO)
  if (corte >= 12) titulo = titulo.slice(0, corte) // corte que deixaria título curto demais ("Ganhe") é ignorado

  // No máximo 8 palavras e 60 letras, sem cortar palavra no meio
  titulo = titulo.split(' ').slice(0, 8).join(' ')
  if (titulo.length > 60) titulo = titulo.slice(0, 60).replace(/\s+\S*$/, '')
  titulo = tirarSobraDoFim(suavizarMaiusculas(titulo))

  // Maiúscula no começo, menos em palavras como "iPhone" (que já têm maiúscula no meio)
  return /^[a-z]+[A-Z]/.test(titulo) ? titulo : titulo.charAt(0).toUpperCase() + titulo.slice(1)
}


// -----------------------------------------------------------------------------
// RASCUNHO COMPLETO PELO MOTOR LOCAL (plano B)
// -----------------------------------------------------------------------------
export function rascunhoLocal(indice: number, texto: string): Rascunho {
  const eh_anuncio = ehAnuncioPeloMotorLocal(texto)
  const { preco: precoSemCategoria } = extrairPreco(texto, null)
  // Anúncio com preço e sem categoria reconhecida: o mais comum no grupo é produto
  const categoria = adivinharCategoria(texto) ?? (eh_anuncio && precoSemCategoria ? 'produtos' : null)
  const { preco, tipo_preco } = extrairPreco(texto, categoria)

  return {
    indice,
    eh_anuncio,
    categoria,
    titulo: montarTitulo(texto),
    descricao: texto.trim().slice(0, 1000),
    preco,
    tipo_preco,
    whatsapp: extrairWhatsapp(texto),
    bairro: extrairBairro(texto),
    alerta: procurarAlerta(texto, preco),
    confianca: 0.4, // baixa de propósito: são regras, não IA. A Revisão mostra "confira".
  }
}
