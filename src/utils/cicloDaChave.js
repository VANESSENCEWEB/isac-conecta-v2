// =============================================================================
// CICLO DA ANIMAÇÃO "CHAVE RESERVA" (tela Esqueci minha senha, só no computador)
// A história, em 4 fases, repetindo sem parar:
//   1. digitando  → a pessoa digita o código de recuperação;
//   2. conferindo → o código vai até o cadeado e é conferido;
//   3. aberto     → o cadeado abre: senha nova criada;
//   4. novo       → nasce um código NOVO para anotar (o antigo deixa de valer).
// Regra pura (sem React e sem tela), para poder testar.
// Os códigos são INVENTADOS, só para a animação.
// =============================================================================

export const CODIGO_ANTIGO = 'K7QM-4TXD-9HWB'
export const CODIGO_NOVO = 'P3VX-8KRN-2GTA'

// Cada fase: nome e quanto tempo fica na tela (em milissegundos).
export const FASES = [
  { id: 'digitando', ms: 2800 },
  { id: 'conferindo', ms: 1300 },
  { id: 'aberto', ms: 1500 },
  { id: 'novo', ms: 3000 },
]

// Fase mostrada, parada, para quem pediu menos animação: o fim da história.
export const FASE_PARADA = 'novo'

// Diz qual fase vem depois desta (a última volta para a primeira).
// Recebe o id da fase atual.
// Devolve o id da próxima. Id desconhecido recomeça do início.
export function proximaFase(id) {
  const posicao = FASES.findIndex((fase) => fase.id === id)
  return FASES[(posicao + 1) % FASES.length].id
}

// Diz quanto tempo uma fase dura.
// Recebe o id da fase.
// Devolve os milissegundos (0 para id desconhecido).
export function duracaoDaFase(id) {
  return FASES.find((fase) => fase.id === id)?.ms ?? 0
}

// Quanto tempo leva para aparecer cada letra do código na fase "digitando".
// Deixa uma pausa no fim, para a pessoa ler o código completo antes de ele sair.
// Recebe o código.
// Devolve os milissegundos entre uma letra e outra.
export function intervaloDaLetra(codigo = CODIGO_ANTIGO) {
  const pausaNoFim = 700
  return Math.floor((duracaoDaFase('digitando') - pausaNoFim) / codigo.length)
}

// Corta o código no tanto de letras já "digitadas".
// Recebe o código e quantas letras já apareceram (passa do total sem quebrar).
// Devolve o pedaço visível.
export function codigoDigitado(codigo, letras) {
  const quantas = Math.max(0, Math.min(codigo.length, Math.floor(letras)))
  return codigo.slice(0, quantas)
}

// Qual dos 3 passos da legenda acende em cada fase:
// 1 = telefone + código, 2 = senha nova, 3 = código novo para anotar.
// Recebe o id da fase.
// Devolve 1, 2 ou 3.
export function passoDaFase(id) {
  if (id === 'aberto') {
    return 2
  }

  if (id === 'novo') {
    return 3
  }

  return 1
}
