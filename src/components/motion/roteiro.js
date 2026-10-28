// =============================================================================
// ROTEIRO DA ANIMAÇÃO (lógica pura, sem tela)
// Decide a ordem do que aparece na tela Processando. Fica separado do React
// para dar para testar sozinho (roteiro.test.js).
//
// A ideia: a Edge Function devolve tudo de uma vez. Enquanto ela trabalha,
// a tela mostra a espera. Quando a resposta chega, a tela "reproduz" alguns
// itens reais, um por um (a mensagem entra, a IA lê, extrai os dados e o card
// nasce). Depois mostra o resto de uma vez. Nada é inventado: tudo vem da resposta.
// =============================================================================

// Quanto tempo (ms) cada parte do ciclo de um item fica na tela.
export const DURACOES = {
  entra: 300,   // a bolha da mensagem aparece
  le: 550,      // borda coral: a IA está lendo
  extrai: 450,  // os chips "A IA achou" aparecem
  card: 420,    // o card nasce na lista
  checando: 600, // última etapa antes do "Pronto"
}

// A ordem das partes do ciclo de cada item.
export const SUBPASSOS = ['entra', 'le', 'extrai', 'card']

// Frases do "log ao vivo" enquanto a função ainda não respondeu.
export const FRASES_DA_ESPERA = [
  'Lendo as mensagens da conversa…',
  'Separando o que é anúncio do que é conversa…',
  'Procurando preço, categoria e contato…',
  'Conferindo repetidos e possíveis golpes…',
]

// As 4 etapas mostradas nas barrinhas.
export const ETAPAS = ['Ler', 'Separar', 'Extrair', 'Checar']

// Escolhe quais itens serão animados um por um.
// Recebe a lista de itens da resposta e o máximo de itens animados.
// Devolve até "maximo" itens. Se houver um com alerta (golpe) mais para o fim,
// ele entra no último lugar: a moderação de golpe é o que mais chama atenção.
export function escolherAnimados(itens, maximo = 4) {
  const lista = Array.isArray(itens) ? itens : []
  const escolhidos = lista.slice(0, maximo)

  const temAlerta = escolhidos.some((item) => item.alerta)
  const alertaDepois = lista.slice(maximo).find((item) => item.alerta)

  if (!temAlerta && alertaDepois && escolhidos.length === maximo) {
    escolhidos[maximo - 1] = alertaDepois
  }

  return escolhidos
}

// Diz qual é o próximo quadro da animação.
// Recebe o quadro atual { indice, subpasso } e quantos itens serão animados.
// Devolve o próximo quadro, ou null quando todos os itens terminaram.
export function proximoQuadro(quadro, total) {
  const posicao = SUBPASSOS.indexOf(quadro.subpasso)

  if (posicao < SUBPASSOS.length - 1) {
    return { indice: quadro.indice, subpasso: SUBPASSOS[posicao + 1] }
  }

  if (quadro.indice + 1 < total) {
    return { indice: quadro.indice + 1, subpasso: SUBPASSOS[0] }
  }

  return null
}

// Calcula os contadores no meio da animação, proporcionais ao que já apareceu.
// Recebe o resumo da resposta, os itens animados e quantos cards já nasceram.
// Devolve { lidas, anuncios, paraRevisar } para a tela.
export function contadoresParciais(resumo, animados, cardsMostrados) {
  const total = Math.max(1, animados.length)
  const mostrados = animados.slice(0, cardsMostrados)

  return {
    lidas: Math.round(((resumo?.mensagens_lidas ?? 0) * cardsMostrados) / total),
    anuncios: mostrados.filter((item) => !item.repetido_na_conversa).length,
    paraRevisar: mostrados.filter((item) => item.alerta).length,
  }
}

// Contadores finais: os números exatos da resposta.
// Recebe o resumo.
// Devolve { lidas, anuncios, paraRevisar }.
export function contadoresFinais(resumo) {
  return {
    lidas: resumo?.mensagens_lidas ?? 0,
    anuncios: resumo?.anuncios ?? 0,
    paraRevisar: resumo?.para_revisar ?? 0,
  }
}

// Esconde o fim do telefone (para a tela não expor contatos numa apresentação).
// Recebe só os dígitos, com DDD (ex.: "81997012210").
// Devolve "9 9701-••••" (sem o DDD), ou "" se não houver telefone.
export function mascararTelefone(digitos) {
  const numero = String(digitos || '').replace(/\D/g, '').slice(2) // tira o DDD
  if (numero.length < 8) {
    return ''
  }

  const meio = numero.slice(0, -4)
  const inicio = meio.length === 5 ? `${meio[0]} ${meio.slice(1)}` : meio
  return `${inicio}-••••`
}

// Esconde o fim dos telefones dentro de um texto (a bolha da mensagem).
// Recebe o texto.
// Devolve o texto com os 4 últimos dígitos de cada telefone trocados por ••••.
export function mascararTelefonesNoTexto(texto) {
  return String(texto || '').replace(
    /((?:\+?55[\s.-]?)?(?:\(?\d{2}\)?[\s.-]?)?9?[\s.-]?\d{4}[\s.-]?)\d{4}\b/g,
    '$1••••',
  )
}

// Escolhe a etiqueta do card montado.
// Recebe o item da resposta.
// Devolve { texto, tipo }. "tipo" vira a cor: alerta, repetido, ok ou confira.
export function etiquetaDoItem(item) {
  if (item.alerta) {
    const proibido = /proibido/i.test(item.alerta)
    return { texto: proibido ? 'Item proibido' : 'Possível golpe', tipo: 'alerta' }
  }

  if (item.incluido_manual) {
    return { texto: 'Você incluiu', tipo: 'confira' }
  }

  if (item.repetido_na_conversa) {
    return { texto: 'Repetido · agrupado', tipo: 'repetido' }
  }

  if (item.ja_publicado_id) {
    return { texto: 'Você já publicou', tipo: 'repetido' }
  }

  if ((item.confianca ?? 0) >= 0.6) {
    return { texto: 'IA · confiança alta', tipo: 'ok' }
  }

  return { texto: 'Confira na revisão', tipo: 'confira' }
}

// Escolhe o título grande da tela.
// Recebe a fase ('esperando', 'reproduzindo', 'checando', 'pronto' ou 'erro') e o resumo.
// Devolve o texto.
export function tituloDaFase(fase, resumo) {
  if (fase === 'erro') {
    return 'Não deu para analisar agora'
  }

  if (fase !== 'pronto') {
    return 'A IA está organizando o grupo do bairro'
  }

  const anuncios = resumo?.anuncios ?? 0

  if (anuncios === 0) {
    return 'Não achamos anúncios nesta conversa'
  }

  return anuncios === 1 ? 'Pronto! 1 anúncio organizado' : `Pronto! ${anuncios} anúncios organizados`
}

// Acha os trechos para pintar dentro da mensagem: o telefone e o preço.
// Recebe o texto (já com o telefone mascarado) e o preço que a IA achou.
// Devolve uma lista de pedaços { texto, tipo }. tipo: 'contato', 'preco' ou null (texto comum).
// Assim o React mostra cada pedaço com <mark>, sem montar HTML na mão (mais seguro).
export function separarTrechos(texto, preco) {
  const regras = [{ tipo: 'contato', regra: /(?:\+?55[\s.-]?)?(?:\(?\d{2}\)?[\s.-]?)?9?[\s.-]?\d{4}[\s.-]?••••/ }]

  if (typeof preco === 'number' && preco > 0) {
    const inteiro = Math.trunc(preco)
    const comPonto = inteiro.toLocaleString('pt-BR') // 1.250
    regras.push({
      tipo: 'preco',
      regra: new RegExp(`(?:R\\$\\s*)?(?<![\\d.])(?:${inteiro}|${comPonto.replace('.', '\\.')})(?:,\\d{2})?(?![\\d-])(?:\\s*(?:reais|conto|contos|pila))?`, 'i'),
    })
  }

  const pedacos = [{ texto, tipo: null }]

  for (const { tipo, regra } of regras) {
    for (let i = 0; i < pedacos.length; i++) {
      const pedaco = pedacos[i]
      if (pedaco.tipo) continue
      const achado = pedaco.texto.match(regra)
      if (!achado) continue

      const inicio = achado.index
      const fim = inicio + achado[0].length
      pedacos.splice(
        i, 1,
        { texto: pedaco.texto.slice(0, inicio), tipo: null },
        { texto: achado[0], tipo },
        { texto: pedaco.texto.slice(fim), tipo: null },
      )
      break // um trecho de cada tipo basta
    }
  }

  return pedacos.filter((pedaco) => pedaco.texto !== '')
}

// Junta à resposta da IA os anúncios que a pessoa incluiu à mão ("É anúncio").
// Recebe a resposta original e a lista de itens incluídos.
// Devolve uma resposta nova (a original não muda): itens somados, ignoradas sem
// as que foram incluídas e o resumo com os números certos.
export function juntarIncluidos(resultado, incluidos) {
  if (!resultado) {
    return resultado
  }

  if (!incluidos?.length) {
    return resultado
  }

  const indicesIncluidos = new Set(incluidos.map((item) => item.indice))
  const resumo = resultado.resumo ?? {}

  return {
    ...resultado,
    itens: [...(resultado.itens ?? []), ...incluidos],
    ignoradas: (resultado.ignoradas ?? []).filter((mensagem) => !indicesIncluidos.has(mensagem.indice)),
    resumo: {
      ...resumo,
      anuncios: (resumo.anuncios ?? 0) + incluidos.length,
      para_revisar: (resumo.para_revisar ?? 0) + incluidos.filter((item) => item.alerta).length,
      ignoradas: Math.max(0, (resumo.ignoradas ?? 0) - incluidos.length),
    },
  }
}

// Por que a IA não foi usada, em português (o código vem da função, sem detalhe da conta).
// Recebe o código (motivo_local) ou null.
// Devolve a frase. Ajuda a equipe a saber o que arrumar no Supabase.
export function textoDoMotivo(motivo) {
  if (motivo === 'sem_chave') return 'A IA não está ligada: falta a chave LLM_API_KEY nos secrets do Supabase.'
  if (motivo === 'http_401' || motivo === 'http_403') return 'A chave da IA foi recusada (pode ter vencido).'
  if (motivo === 'http_429') return 'A IA atingiu o limite de uso agora. Tente de novo em 1 minuto.'
  if (motivo === 'tempo_esgotado') return 'A IA demorou demais para responder.'
  if (motivo === 'resposta_invalida') return 'A IA respondeu de um jeito inesperado.'
  if (motivo && motivo.startsWith('http_')) return `A IA respondeu com erro (${motivo.replace('http_', '')}).`
  return 'A IA estava indisponível agora.'
}
