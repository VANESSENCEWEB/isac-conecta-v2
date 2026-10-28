// Corta um texto no limite da IA (8.000 caracteres, o mesmo de classificarTexto).
// Recebe o texto e, se quiser, outro limite.
// Devolve o texto usado, se precisou cortar e quantos caracteres tinha antes.
export function cortarTexto(texto, limite = 8000) {
  const completo = String(texto ?? '')

  if (completo.length <= limite) {
    return { texto: completo, cortou: false, total: completo.length }
  }

  return {
    texto: completo.slice(0, limite),
    cortou: true,
    total: completo.length,
  }
}

// Corta guardando o FIM do texto (as mensagens mais recentes de uma conversa),
// começando numa linha inteira, para não mandar meia mensagem para a IA.
// Recebe o texto e, se quiser, outro limite.
// Devolve o mesmo formato de cortarTexto.
export function cortarGuardandoOFim(texto, limite = 8000) {
  const completo = String(texto ?? '')

  if (completo.length <= limite) {
    return { texto: completo, cortou: false, total: completo.length }
  }

  const fim = completo.slice(-limite)
  const quebra = fim.indexOf('\n')
  // Se o pedaço começa no meio de uma linha, pula até a próxima linha
  const inteiro = quebra >= 0 && completo[completo.length - limite - 1] !== '\n' ? fim.slice(quebra + 1) : fim

  return { texto: inteiro, cortou: true, total: completo.length, doFim: true }
}
