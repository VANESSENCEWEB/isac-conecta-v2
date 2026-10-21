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
