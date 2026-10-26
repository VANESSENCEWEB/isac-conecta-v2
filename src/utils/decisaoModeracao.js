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
    'Falta foto (obrigatória em produtos e imóveis)',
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

// "Retirar do ar" (denúncias, etapa 9b) usa os mesmos motivos e mensagens de "Recusar".
MOTIVOS.retirar = MOTIVOS.recusar

// Mensagens prontas, educadas e formais, para cada motivo (a equipe pode editar antes de enviar).
// Escritas para quem anunciou: começam com cumprimento, explicam e dizem o que fazer.
export const MODELOS_DE_MENSAGEM = {
  'Falta foto (obrigatória em produtos e imóveis)':
    'Olá! Seu anúncio está quase pronto. Para produtos e imóveis, pedimos pelo menos 1 foto: ela passa confiança e ajuda quem procura. Toque em Editar, adicione a foto e reenvie.',
  'Falta informação (preço, bairro ou como entregar)':
    'Olá! Obrigado por anunciar no ISAC Conecta. Para publicar, falta uma informação importante: confira o preço, o bairro e se você entrega ou se é para retirar. Edite o anúncio e reenvie, que a gente aprova rapidinho.',
  'Título ou categoria não combinam com o anúncio':
    'Olá! Seu anúncio está quase pronto. O título ou a categoria não combinam com o que você está oferecendo, e isso atrapalha quem procura. Ajuste o título e a categoria e reenvie, por favor.',
  'Descrição confusa':
    'Olá! Ficamos com dúvida sobre o que está sendo oferecido. Explique em poucas palavras o que é, o estado (novo ou usado) e as condições. Depois é só reenviar.',
  'Item proibido nos Termos de uso':
    'Olá. Não podemos publicar este anúncio porque o item está na lista do que é proibido nos Termos de uso do ISAC Conecta. Se você acha que houve um engano, fale com a equipe do ISAC.',
  'Possível golpe':
    'Olá. Este anúncio tem sinais comuns de golpe (como pedido de pagamento adiantado ou preço muito abaixo do normal) e, para proteger a vizinhança, ele não foi publicado. Se houve um engano, fale com a equipe do ISAC.',
  'Anúncio repetido':
    'Olá! Já existe um anúncio igual a este no ar, então não publicamos a cópia. Se quiser mudar alguma coisa, edite o anúncio que já está publicado em Meus anúncios.',
  'Não é um anúncio':
    'Olá! A mensagem parece um recado ou uma conversa, e não uma oferta. O ISAC Conecta é só para anúncios de produtos, serviços, vagas, imóveis, eventos e ações comunitárias.',
  'Usa dados de outra pessoa':
    'Olá. Este anúncio usa o nome ou o contato de outra pessoa. Por segurança, cada pessoa só pode publicar os próprios anúncios, com o número da própria conta.',
}

// Devolve a mensagem pronta de um motivo.
// Recebe o motivo escolhido.
// Devolve o texto, ou vazio para "Outro motivo" (a equipe escreve).
export function modeloDoMotivo(motivo) {
  return MODELOS_DE_MENSAGEM[motivo] || ''
}

// Textos da folha para cada ação.
export const TEXTOS_DA_ACAO = {
  aprovar: { titulo: 'Aprovar anúncio', botao: 'Aprovar e publicar', resultado: 'Aprovado. O anúncio já está na vitrine.' },
  ajuste: { titulo: 'Pedir ajuste', botao: 'Enviar pedido de ajuste', resultado: 'Pedido de ajuste enviado para quem anunciou.' },
  recusar: { titulo: 'Recusar anúncio', botao: 'Recusar anúncio', resultado: 'Anúncio recusado. Quem anunciou vai ver o motivo.' },
  retirar: { titulo: 'Retirar do ar', botao: 'Retirar do ar', resultado: 'Anúncio retirado do ar. Quem anunciou vai ver o motivo.' },
}

// Confere a decisão antes de mandar para o banco.
// Recebe { acao, motivo, mensagem }.
// Devolve a frase do problema, ou vazio quando dá para enviar.
export function erroDaDecisao({ acao, motivo = '', mensagem = '' }) {
  if (!['aprovar', 'ajuste', 'recusar', 'retirar'].includes(acao)) {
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
