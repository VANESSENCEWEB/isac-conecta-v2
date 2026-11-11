// =============================================================================
// CENA 4 (7 a 9 s): a equipe do ISAC.
// Três colaboradores de camiseta verde "ISAC". Quando o envelope chega e abre
// (7,2 s), eles levantam os braços, pulam e aparecem os balões "Confirmado!".
// Antes disso ficam parados, só respirando.
// =============================================================================

import { crescerDe, escrever, retangulo, sombraSuave } from './desenhosBase.js'
import { DISTANCIA_CAMERA, LARGURA, PESSOAS_X, degrau, interpolar, pop, progresso } from './linhaDoTempo.js'

const CHAO = 940 // y dos pés das pessoas (em cima da areia)
const ESCALA = 0.8

// Cápsula (retângulo com as pontas totalmente redondas): braço e manga.
// Recebe o ctx, x, y, largura, altura e a cor. Não devolve valor.
function capsula(ctx, x, y, largura, altura, cor) {
  ctx.fillStyle = cor
  retangulo(ctx, x, y, largura, altura, largura / 2)
  ctx.fill()
}

// Cabelo de cada pessoa: curto, coque e cacheado.
// Recebe o ctx, o número da pessoa (0, 1 ou 2) e a cor. Não devolve valor.
function desenharCabelo(ctx, pessoa, cor) {
  ctx.fillStyle = cor

  if (pessoa === 2) {
    for (let i = 0; i < 7; i++) {
      const angulo = Math.PI * (1.05 + i * 0.15)
      ctx.beginPath()
      ctx.arc(Math.cos(angulo) * 66, -446 + Math.sin(angulo) * 66, 28, 0, Math.PI * 2)
      ctx.fill()
    }
    return
  }

  ctx.beginPath()
  ctx.arc(0, -448, 77, Math.PI * 1.02, Math.PI * 1.98)
  ctx.closePath()
  ctx.fill()

  if (pessoa === 1) {
    ctx.beginPath()
    ctx.arc(0, -526, 30, 0, Math.PI * 2)
    ctx.fill()
  }
}

// Rosto: olhos, sobrancelhas, bochechas e boca. Animado pela excitação (0 a 1):
// parado = olhos abertos e sorriso; animado = olhos fechados de alegria e boca aberta.
// Recebe o ctx, a paleta e a excitação. Não devolve valor.
function desenharRosto(ctx, paleta, excitacao) {
  ctx.strokeStyle = paleta.rosto
  ctx.lineCap = 'round'

  for (const x of [-26, 26]) {
    ctx.lineWidth = 7
    if (excitacao > 0.5) {
      ctx.beginPath()
      ctx.arc(x, -440, 13, Math.PI, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.fillStyle = paleta.rosto
      ctx.beginPath()
      ctx.arc(x, -446, 8, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(x - 14, -476 - 8 * excitacao)
    ctx.quadraticCurveTo(x, -486 - 8 * excitacao, x + 14, -476 - 8 * excitacao)
    ctx.stroke()
  }

  ctx.save()
  ctx.globalAlpha = 0.45
  ctx.fillStyle = paleta.bochecha
  ctx.beginPath()
  ctx.arc(-46, -418, 12, 0, Math.PI * 2)
  ctx.arc(46, -418, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  if (excitacao > 0.5) {
    ctx.fillStyle = paleta.boca
    ctx.beginPath()
    ctx.arc(0, -426, 27, 0, Math.PI)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = paleta.lingua
    ctx.beginPath()
    ctx.ellipse(0, -406, 14, 8, 0, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(0, -430, 20, 0.2 * Math.PI, 0.8 * Math.PI)
  ctx.stroke()
}

// Desenha uma pessoa da equipe.
// Recebe o ctx, a paleta, o x na tela, o número da pessoa (0 a 2) e o segundo t.
// Não devolve valor.
function desenharPessoa(ctx, paleta, x, pessoa, t) {
  const excitacao = degrau(7.2, 7.45, t)
  const pulo = t > 7.4 ? 30 * Math.abs(Math.sin((t - 7.4) * Math.PI * 1.7 + pessoa * 0.9)) * excitacao : 0
  const balanco = (1 - excitacao) * 3 * Math.sin(t * 4 + pessoa * 1.7)

  // Sombra no chão: encolhe quando a pessoa está no ar.
  ctx.fillStyle = paleta.sombraChao
  ctx.beginPath()
  ctx.ellipse(x, CHAO + 4, 76 * (1 - pulo / 160), 13, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.translate(x, CHAO - pulo + balanco * 0.5)
  ctx.scale(ESCALA, ESCALA)

  // Pernas e tênis.
  ctx.fillStyle = paleta.calca
  ctx.fillRect(-62, -150, 56, 142)
  ctx.fillRect(6, -150, 56, 142)
  ctx.fillStyle = paleta.espuma
  ctx.strokeStyle = paleta.areiaEscura
  ctx.lineWidth = 3
  for (const dx of [-74, 2]) {
    retangulo(ctx, dx, -16, 72, 24, 12)
    ctx.fill()
    ctx.stroke()
  }

  // Braços: para baixo (parado) ou levantados em V (animado).
  for (const lado of [-1, 1]) {
    const parado = 0.2 + 0.05 * Math.sin(t * 3 + pessoa + lado)
    const levantado = 2.55 + 0.22 * Math.sin(t * 9 + pessoa * 1.3 + lado * 2)
    ctx.save()
    ctx.translate(lado * 80, -322)
    // lado -1 (esquerda): girar para + leva a mão para a esquerda; lado 1: para -.
    ctx.rotate(-lado * interpolar(parado, levantado, excitacao))
    capsula(ctx, -15, 0, 30, 128, paleta.pele[pessoa])
    capsula(ctx, -21, -4, 42, 74, paleta.verde)
    ctx.restore()
  }

  // Camiseta verde com "ISAC".
  ctx.fillStyle = paleta.verde
  retangulo(ctx, -84, -350, 168, 205, [54, 54, 26, 26])
  ctx.fill()
  ctx.save()
  ctx.letterSpacing = '3px'
  escrever(ctx, 'ISAC', 0, -238, `800 38px ${paleta.fonteTexto}`, paleta.textoInverso, 'center')
  ctx.restore()

  // Pescoço, cabeça, orelhas, cabelo e rosto.
  ctx.fillStyle = paleta.pele[pessoa]
  ctx.fillRect(-16, -374, 32, 34)
  ctx.beginPath()
  ctx.arc(0, -440, 72, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(-71, -436, 14, 0, Math.PI * 2)
  ctx.arc(71, -436, 14, 0, Math.PI * 2)
  ctx.fill()
  desenharCabelo(ctx, pessoa, paleta.cabelo[pessoa])
  desenharRosto(ctx, paleta, excitacao)
  ctx.restore()
}

// Balão "Confirmado!" em cima da cabeça de uma pessoa. Nasce em "pop" e balança um pouco.
// Recebe o ctx, a paleta, o x da ponta do balão, o y da ponta, o segundo em que nasce e o segundo atual.
// Não devolve valor.
function desenharBalao(ctx, paleta, x, y, nasceEm, t) {
  const escala = pop(progresso(t, nasceEm, nasceEm + 0.3))
  if (escala <= 0.01) {
    return
  }

  const balanco = t > nasceEm + 0.3 ? 4 * Math.sin((t - nasceEm) * 6) : 0
  const largura = 226
  const altura = 76

  ctx.save()
  crescerDe(ctx, escala, x, y)
  ctx.translate(0, balanco)
  sombraSuave(ctx, paleta, true)
  ctx.fillStyle = paleta.superficie
  retangulo(ctx, x - largura / 2, y - altura - 16, largura, altura, 28)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x - 15, y - 18)
  ctx.lineTo(x + 15, y - 18)
  ctx.lineTo(x, y)
  ctx.closePath()
  ctx.fill()
  sombraSuave(ctx, paleta, false)
  escrever(ctx, 'Confirmado!', x, y - altura / 2 - 16 + 11, `800 31px ${paleta.fonteTitulo}`, paleta.verde, 'center')
  ctx.restore()
}

// Desenha a equipe e os balões. Só começa depois que a câmera já mostra as pessoas.
// Recebe o ctx, o segundo t, a posição da câmera e a paleta. Não devolve valor.
export function desenharEquipe(ctx, t, camera, paleta) {
  if (t < 5.6) {
    return
  }

  PESSOAS_X.forEach((posicao, pessoa) => {
    const x = DISTANCIA_CAMERA + posicao - camera
    if (x > -200 && x < LARGURA + 200) {
      desenharPessoa(ctx, paleta, x, pessoa, t)
    }
  })

  PESSOAS_X.forEach((posicao, pessoa) => {
    const x = DISTANCIA_CAMERA + posicao - camera
    desenharBalao(ctx, paleta, x, 508 - (pessoa === 1 ? 20 : 0), 7.45 + 0.25 * pessoa, t)
  })
}
