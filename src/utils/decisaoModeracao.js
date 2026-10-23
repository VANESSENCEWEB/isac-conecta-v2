// =============================================================================
// DECISÃO DA MODERAÇÃO (regras puras, sem falar com o banco)
// A lista de motivos e a conferência antes de enviar. O banco confere de novo
// (supabase/migrations/008_moderar_anuncio.sql): esta parte só deixa a tela mais clara.
// =============================================================================

export const LIMITE_MOTIVO = 120
export const LIMITE_MENSAGEM = 500

// Motivos de cada ação, na ordem em que aparecem na folha.
export const MOTIVOS = {
  ajuste: [
    'Falta informação (preço, bairro ou como entregar)',
    'Título ou categoria não combinam com o anúncio',
    'Descrição confusa',
    'Outro motivo',
  ],
  recusar: [
    'Item proibido nos Termos de uso',
    'Possível golpe',
    'Anúncio repetido',
    'Não é um anúncio',
    'Usa dados de outra pessoa',
    'Outro motivo',
  ],
}

// Textos da folha para cada ação.
export const TEXTOS_DA_ACAO = {
  aprovar: { titulo: 'Aprovar anúncio', botao: 'Aprovar e publicar', resultado: 'Aprovado. O anúncio já está na vitrine.' },
  ajuste: { titulo: 'Pedir ajuste', botao: 'Enviar pedido de ajuste', resultado: 'Pedido de ajuste enviado para quem anunciou.' },
  recusar: { titulo: 'Recusar anúncio', botao: 'Recusar anúncio', resultado: 'Anúncio recusado. Quem anunciou vai ver o motivo.' },
}

// Confere a decisão antes de mandar para o banco.
// Recebe { acao, motivo, mensagem }.
// Devolve a frase do problema, ou vazio quando dá para enviar.
export function erroDaDecisao({ acao, motivo = '', mensagem = '' }) {
  if (!['aprovar', 'ajuste', 'recusar'].includes(acao)) {
    return 'Escolha Aprovar, Pedir ajuste ou Recusar.'
  }

  if (acao === 'aprovar') {
    return ''
  }

  if (!motivo.trim()) {
    return 'Escolha o motivo.'
  }

  if (!MOTIVOS[acao].includes(motivo)) {
    return 'Escolha um motivo da lista.'
  }

  if (!mensagem.trim()) {
    return 'Escreva uma mensagem para quem anunciou. Ela vai ler isso.'
  }

  if (mensagem.length > LIMITE_MENSAGEM) {
    return `A mensagem pode ter até ${LIMITE_MENSAGEM} caracteres.`
  }

  return ''
}

// Diz há quanto tempo o anúncio espera na fila.
// Recebe a data em texto (ISO) e "agora" (dá para mudar nos testes).
// Devolve "há 5 min", "há 3 h" ou "há 2 dias".
export function tempoNaFila(dataIso, agora = new Date()) {
  const minutos = Math.max(0, Math.floor((agora.getTime() - new Date(dataIso).getTime()) / 60000))

  if (Number.isNaN(minutos)) {
    return ''
  }

  if (minutos < 60) {
    return `há ${minutos} min`
  }

  const horas = Math.floor(minutos / 60)

  if (horas < 24) {
    return `há ${horas} h`
  }

  const dias = Math.floor(horas / 24)
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`
}
