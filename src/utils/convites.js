// =============================================================================
// CONVITES (regras puras, sem falar com o banco) · decisão D15
// Dividir a conversa do grupo em partes para a IA, transformar os itens da IA em
// linhas da tabela "convites", agrupar a fila por pessoa e montar a mensagem do WhatsApp.
// O banco confere tudo de novo (supabase/migrations/005_convites.sql).
// =============================================================================

export const LIMITE_POR_PARTE = 8000 // o mesmo limite da função da IA
export const MAXIMO_DE_PARTES = 10 // até 80 mil letras por importação (protege a cota da IA)

// Divide a conversa em partes de até 8.000 letras, sem cortar uma linha no meio.
// Recebe o texto inteiro.
// Devolve { partes, cortado }. cortado = true quando passou de 10 partes e o fim ficou de fora.
export function dividirConversa(texto, limite = LIMITE_POR_PARTE, maximo = MAXIMO_DE_PARTES) {
  const linhas = String(texto || '').replace(/\r\n/g, '\n').split('\n')
  const partes = []
  let atual = ''

  for (const linha of linhas) {
    // Uma linha sozinha maior que o limite (raro) entra cortada.
    const pedaco = linha.length > limite ? linha.slice(0, limite) : linha
    const junto = atual ? `${atual}\n${pedaco}` : pedaco

    if (junto.length > limite) {
      partes.push(atual)
      atual = pedaco
    } else {
      atual = junto
    }
  }

  if (atual.trim()) {
    partes.push(atual)
  }

  const cheias = partes.filter((parte) => parte.trim().length >= 5)
  return { partes: cheias.slice(0, maximo), cortado: cheias.length > maximo }
}

// Junta os itens de várias partes numa lista só, sem repetir o mesmo anúncio da mesma pessoa.
// Recebe a lista de respostas da IA (cada uma com "itens").
// Devolve a lista de itens, cada um com uma "chave" para a tela.
export function juntarItens(respostas) {
  const vistos = new Set()
  const itens = []

  for (const resposta of respostas) {
    for (const item of resposta?.itens || []) {
      const telefone = telefoneDoItem(item)
      const assinatura = `${telefone || item.nome_no_grupo || ''}|${String(item.titulo || '').trim().toLowerCase()}`

      if (vistos.has(assinatura)) {
        continue
      }

      vistos.add(assinatura)
      itens.push({ ...item, chave: `item-${itens.length}`, telefone })
    }
  }

  return itens
}

// O telefone de quem anunciou: o número escrito no anúncio ou o "nome" que é um telefone.
// Recebe o item da IA.
// Devolve só os dígitos, com DDD e sem o 55 (10 ou 11 dígitos), ou vazio.
export function telefoneDoItem(item) {
  let numero = String(item?.whatsapp || item?.telefone_do_autor || '').replace(/\D/g, '')

  if ((numero.length === 12 || numero.length === 13) && numero.startsWith('55')) {
    numero = numero.slice(2)
  }

  return /^[0-9]{10,11}$/.test(numero) ? numero : ''
}

// Transforma um item da IA numa linha da tabela "convites".
// Recebe o item (já com a categoria escolhida), o nome do grupo e o Map slug → id das categorias.
// Devolve a linha, ou null se faltar a categoria ou o título.
export function linhaDoConvite(item, grupo, idsDasCategorias) {
  const categoriaId = idsDasCategorias.get(item.categoria)
  const titulo = String(item.titulo || '').trim().slice(0, 80)

  if (!categoriaId || titulo.length < 3) {
    return null
  }

  const tipoPreco = ['valor', 'a_combinar', 'gratis', 'diaria', 'salario'].includes(item.tipo_preco) ? item.tipo_preco : 'a_combinar'
  let preco = typeof item.preco === 'number' && item.preco >= 0 ? item.preco : null

  if (tipoPreco === 'a_combinar') {
    preco = null
  } else if (tipoPreco === 'gratis') {
    preco = 0
  }

  return {
    grupo: String(grupo || '').trim().slice(0, 80) || null,
    nome_no_grupo: String(item.nome_no_grupo || '').trim().slice(0, 60) || null,
    telefone: item.telefone || telefoneDoItem(item) || null,
    texto_original: String(item.texto_original || '').slice(0, 4000) || null,
    alerta: item.alerta ? String(item.alerta).slice(0, 300) : null,
    categoria_id: categoriaId,
    titulo,
    descricao: String(item.descricao || '').slice(0, 1000),
    preco,
    tipo_preco: tipoPreco,
    bairro: String(item.bairro || '').trim().slice(0, 60) || null,
  }
}

// Agrupa a fila por pessoa: os anúncios do mesmo telefone vão num convite só.
// Recebe as linhas da tabela "convites" (status rascunho ou convidado).
// Devolve [{ chave, nome, telefone, status, bloqueio, codigo, expiraEm, convidadoEm, itens }],
// primeiro os que ainda dá para convidar.
export function agruparFila(convites) {
  const grupos = new Map()

  for (const convite of convites) {
    const chave = convite.telefone || `sem-${convite.id}`
    const grupo = grupos.get(chave) || {
      chave,
      nome: convite.nome_no_grupo || '',
      telefone: convite.telefone || '',
      status: convite.status,
      bloqueio: convite.bloqueio || null,
      codigo: convite.codigo,
      idParaConvidar: convite.id,
      expiraEm: convite.expira_em,
      convidadoEm: convite.convidado_em,
      itens: [],
    }

    // Se algum anúncio da pessoa já foi convidado, o grupo inteiro conta como convidado.
    if (convite.status === 'convidado') {
      grupo.status = 'convidado'
      grupo.codigo = convite.codigo
      grupo.convidadoEm = convite.convidado_em
      grupo.expiraEm = convite.expira_em
    } else if (grupo.status === 'rascunho') {
      grupo.idParaConvidar = convite.id
    }

    grupo.nome = grupo.nome || convite.nome_no_grupo || ''
    grupo.bloqueio = grupo.bloqueio || convite.bloqueio || null
    grupo.itens.push(convite)
    grupos.set(chave, grupo)
  }

  const ordem = (grupo) => (grupo.status === 'rascunho' && !grupo.bloqueio ? 0 : grupo.status === 'convidado' ? 1 : 2)
  return [...grupos.values()].sort((a, b) => ordem(a) - ordem(b))
}

// Diz quanto falta para o convite vencer.
// Recebe a data em texto (ISO) e "agora".
// Devolve "vence hoje", "vence amanhã" ou "vence em 5 dias".
export function textoDoPrazo(expiraEm, agora = new Date()) {
  const dias = Math.ceil((new Date(expiraEm).getTime() - agora.getTime()) / 86400000)

  if (Number.isNaN(dias)) {
    return ''
  }

  if (dias <= 0) {
    return 'vence hoje'
  }

  return dias === 1 ? 'vence amanhã' : `vence em ${dias} dias`
}

// Monta o link do convite.
// Recebe o endereço do site (ex.: https://isac-conecta-pi.vercel.app) e o código.
// Devolve o link, ou vazio se o código não tiver o formato certo.
export function linkDoConvite(origem, codigo) {
  if (!/^[0-9a-f]{32}$/.test(String(codigo || ''))) {
    return ''
  }

  return `${String(origem || '').replace(/\/+$/, '')}/convite/${codigo}`
}

// O texto da mensagem que o ISAC manda pelo WhatsApp.
// Recebe o nome no grupo, quantos anúncios e o link.
// Devolve o texto (com a saída "SAIR", obrigatória para a pessoa poder recusar).
export function mensagemDoConvite({ nome, quantidade, link }) {
  const primeiroNome = String(nome || '').replace(/^~\s*/, '').trim().split(/\s+/)[0] || ''
  const saudacao = primeiroNome && !/^\+?\d/.test(primeiroNome) ? `Olá, ${primeiroNome}!` : 'Olá!'
  const anuncio = quantidade > 1 ? `os seus ${quantidade} anúncios` : 'o seu anúncio'

  return [
    `${saudacao} Aqui é o Instituto ISAC.`,
    `Vimos ${anuncio} no grupo do bairro e preparamos tudo para você publicar de graça no ISAC Conecta, a vitrine do bairro.`,
    `É só abrir o link, conferir e confirmar (vale por 7 dias): ${link}`,
    'Se não quiser, toque em "Não quero" no link ou responda SAIR, e não mandamos mais mensagens.',
  ].join('\n\n')
}

// Monta o link do WhatsApp para o número da pessoa, com a mensagem pronta.
// Recebe o telefone (10 ou 11 dígitos, com DDD) e a mensagem.
// Devolve a URL https://wa.me/55..., ou vazio se o telefone não estiver certo.
export function linkWhatsAppDoConvite(telefone, mensagem) {
  const numero = String(telefone || '').replace(/\D/g, '')

  if (!/^[0-9]{10,11}$/.test(numero)) {
    return ''
  }

  return `https://wa.me/55${numero}?text=${encodeURIComponent(mensagem)}`
}
