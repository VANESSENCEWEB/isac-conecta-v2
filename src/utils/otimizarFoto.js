// =============================================================================
// OTIMIZAR A FOTO NO PRÓPRIO CELULAR, ANTES DE ENVIAR
// Uma foto de celular tem uns 3 a 5 MB. Aqui ela vira uns 100 a 300 KB:
//   1. diminui para no máximo 1280 px no lado maior;
//   2. converte para WebP (qualidade 80%). Se o navegador não fizer WebP, usa JPEG.
// Assim gasta menos internet de quem envia, de quem vê e menos espaço no Storage.
// Não precisa de biblioteca nem de servidor: o próprio navegador desenha a foto num
// "canvas" e salva de novo.
// =============================================================================

export const LADO_MAXIMO = 1280
export const TAMANHO_MAXIMO_ORIGINAL = 15 * 1024 * 1024 // 15 MB: acima disso nem tentamos
export const TAMANHO_MAXIMO_FINAL = 1024 * 1024 // 1 MB: o limite do Storage (migration 009)
export const FOTOS_POR_ANUNCIO = 4

// Calcula o tamanho novo, mantendo a proporção.
// Recebe a largura e a altura originais e o lado máximo.
// Devolve { largura, altura } inteiros. Foto pequena não aumenta.
export function medidasReduzidas(largura, altura, maximo = LADO_MAXIMO) {
  const maior = Math.max(largura, altura)

  if (!maior || maior <= maximo) {
    return { largura: Math.round(largura), altura: Math.round(altura) }
  }

  const escala = maximo / maior
  return { largura: Math.round(largura * escala), altura: Math.round(altura * escala) }
}

// Confere se o arquivo escolhido pode ser uma foto.
// Recebe o arquivo do input.
// Devolve a frase do problema, ou vazio quando dá para otimizar.
export function erroDoArquivoDeFoto(arquivo) {
  if (!arquivo) {
    return 'Escolha uma foto.'
  }

  if (!String(arquivo.type || '').startsWith('image/')) {
    return 'Esse arquivo não é uma foto. Use JPG, PNG, HEIC ou WebP.'
  }

  if (arquivo.size > TAMANHO_MAXIMO_ORIGINAL) {
    return 'Essa foto é grande demais (mais de 15 MB).'
  }

  return ''
}

// Escreve o tamanho de um arquivo para a tela: "3,2 MB" ou "180 KB".
// Recebe o tamanho em bytes.
// Devolve o texto.
export function textoDoTamanho(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
  }

  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

// Transforma o desenho do canvas num arquivo.
// Recebe o canvas, o tipo ("image/webp" ou "image/jpeg") e a qualidade (0 a 1).
// Devolve uma promessa com o arquivo (Blob), ou null se o navegador não conseguir.
function canvasParaArquivo(canvas, tipo, qualidade) {
  return new Promise((resolver) => {
    canvas.toBlob((arquivo) => resolver(arquivo), tipo, qualidade)
  })
}

// Calcula o recorte quadrado do meio da foto (para a foto de perfil).
// Recebe a largura e a altura originais.
// Devolve { x, y, lado }: onde começa o quadrado e o tamanho dele.
export function recorteQuadrado(largura, altura) {
  const lado = Math.min(largura, altura)
  return { x: Math.round((largura - lado) / 2), y: Math.round((altura - lado) / 2), lado }
}

// Otimiza a foto: diminui e converte para WebP (ou JPEG, se precisar).
// Só funciona no navegador. Respeita a rotação da foto do celular.
// Recebe o arquivo escolhido e as opções:
//   ladoMaximo → o maior lado da foto final (1280 nos anúncios, 400 na foto de perfil);
//   quadrado   → true corta o meio da foto num quadrado (foto de perfil).
// Devolve { arquivo, tipo, extensao, largura, altura, tamanhoOriginal, tamanhoFinal }, ou { erro }.
export async function otimizarFoto(original, { ladoMaximo = LADO_MAXIMO, quadrado = false } = {}) {
  const erro = erroDoArquivoDeFoto(original)

  if (erro) {
    return { erro }
  }

  let imagem

  try {
    imagem = await createImageBitmap(original, { imageOrientation: 'from-image' })
  } catch {
    return { erro: 'Não conseguimos abrir essa foto. Tente tirar um print dela ou escolher outra.' }
  }

  // No quadrado, só o meio da foto entra; nos anúncios, a foto inteira.
  const corte = quadrado ? recorteQuadrado(imagem.width, imagem.height) : { x: 0, y: 0, lado: 0 }
  const origemLargura = quadrado ? corte.lado : imagem.width
  const origemAltura = quadrado ? corte.lado : imagem.height
  const { largura, altura } = medidasReduzidas(origemLargura, origemAltura, ladoMaximo)
  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  canvas.getContext('2d').drawImage(imagem, corte.x, corte.y, origemLargura, origemAltura, 0, 0, largura, altura)
  imagem.close?.()

  // 1ª tentativa: WebP 80%. Se o navegador não fizer WebP, o tipo volta diferente.
  let arquivo = await canvasParaArquivo(canvas, 'image/webp', 0.8)

  if (!arquivo || arquivo.type !== 'image/webp') {
    arquivo = await canvasParaArquivo(canvas, 'image/jpeg', 0.82)
  }

  // Ainda grande? Tenta de novo com menos qualidade.
  if (arquivo && arquivo.size > TAMANHO_MAXIMO_FINAL) {
    arquivo = await canvasParaArquivo(canvas, arquivo.type, 0.6)
  }

  if (!arquivo || arquivo.size > TAMANHO_MAXIMO_FINAL) {
    return { erro: 'Não conseguimos deixar essa foto leve o bastante. Escolha outra.' }
  }

  return {
    arquivo,
    tipo: arquivo.type,
    extensao: arquivo.type === 'image/webp' ? 'webp' : 'jpg',
    largura,
    altura,
    tamanhoOriginal: original.size,
    tamanhoFinal: arquivo.size,
  }
}
