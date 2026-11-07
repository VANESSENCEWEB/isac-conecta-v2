// Divide um texto em pedaços normais e pedaços em negrito.
// O negrito é marcado com dois asteriscos: "Isto é **importante**."
// Recebe o texto (string). Se vier vazio ou outro tipo, devolve lista vazia.
// Devolve uma lista [{ texto, negrito }], sem pedaços vazios.
// Assim a tela monta <strong> com o React, sem usar HTML vindo de fora.
export function dividirNegrito(texto) {
  if (typeof texto !== 'string' || texto === '') {
    return []
  }

  // split('**') alterna: posição par = texto normal, posição ímpar = negrito.
  return texto
    .split('**')
    .map((pedaco, posicao) => ({ texto: pedaco, negrito: posicao % 2 === 1 }))
    .filter((pedaco) => pedaco.texto !== '')
}

// Tira os asteriscos e devolve só o texto corrido.
// Recebe o texto com ou sem **. Devolve a string limpa (útil para chaves e leitores).
export function textoSemMarcas(texto) {
  return dividirNegrito(texto)
    .map((pedaco) => pedaco.texto)
    .join('')
}
