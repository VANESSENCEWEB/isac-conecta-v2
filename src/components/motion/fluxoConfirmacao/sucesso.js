// =============================================================================
// CENA 5 (9,7 a 11,2 s): estado de sucesso.
// Um círculo cresce a partir do selo "Verificado pelo ISAC" e revela o cartão com o check verde,
// "WhatsApp confirmado" e o botão "Pronto para anunciar".
// =============================================================================

import { circuloComCheck, crescerDe, escrever, retangulo, sombraSuave } from './desenhosBase.js'
import { STATUS, CARTAO } from './instituto.js'
import { ALTURA, pop, progresso, saida, suaveNosDois } from './linhaDoTempo.js'

// A cena de sucesso foi desenhada para começar em 8,6 s; o ATRASO empurra tudo para depois
// do selo "Verificado pelo ISAC" (que fica na tela até 9,7 s).
const ATRASO = 1.1

// Altura (y) do selo "Verificado pelo ISAC": de lá o círculo de sucesso nasce.
const ORIGEM_Y = CARTAO.topo + STATUS.centroY

// Desenha uma linha de título que "sobe" de baixo de uma máscara.
// Recebe o ctx, o texto, x, a linha de base, o instante em que começa e termina, o segundo t e a paleta.
// Não devolve valor.
function linhaQueSobe(ctx, texto, x, base, inicio, fim, t, paleta) {
  const deslocamento = 110 * (1 - saida(progresso(t, inicio, fim)))
  ctx.save()
  ctx.beginPath()
  ctx.rect(x - 10, base - 72, 520, 98)
  ctx.clip()
  escrever(ctx, texto, x, base + deslocamento, `800 72px ${paleta.fonteTitulo}`, paleta.verde)
  ctx.restore()
}

// O botão "Pronto para anunciar" (laranja de publicar, igual ao botão Anunciar do app).
// Recebe o ctx, a paleta, o x e o y do canto do botão e o segundo t.
// Não devolve valor.
function desenharBotaoPronto(ctx, paleta, x, y, t) {
  const escala = pop(progresso(t, 9.4, 9.7))
  if (escala <= 0.01) {
    return
  }

  ctx.save()
  crescerDe(ctx, escala, x, y + 38)
  ctx.fillStyle = paleta.acaoPublicar
  retangulo(ctx, x, y, 420, 76, 38)
  ctx.fill()
  escrever(ctx, 'Pronto para anunciar', x + 32, y + 48, `700 29px ${paleta.fonteTexto}`, paleta.textoSobrePublicar)

  ctx.strokeStyle = paleta.textoSobrePublicar
  ctx.lineWidth = 4.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x + 360, y + 38)
  ctx.lineTo(x + 384, y + 38)
  ctx.moveTo(x + 374, y + 27)
  ctx.lineTo(x + 385, y + 38)
  ctx.lineTo(x + 374, y + 49)
  ctx.stroke()
  ctx.restore()
}

// Desenha o estado de sucesso inteiro. Antes de 9,7 s não desenha nada.
// Recebe o ctx, o segundo t, a paleta e o formato. Não devolve valor.
export function desenharSucesso(ctx, t, paleta, formato) {
  const u = t - ATRASO

  if (u < 8.6) {
    return
  }

  const raio = 1500 * suaveNosDois(progresso(u, 8.6, 9.15))

  ctx.save()
  ctx.beginPath()
  ctx.arc(formato.centroX, ORIGEM_Y, raio, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = paleta.fundo
  ctx.fillRect(0, 0, formato.largura, ALTURA)

  // Tudo daqui para baixo foi desenhado para um palco de 900 de largura: empurramos para o meio.
  ctx.translate(formato.deslocamento, 0)

  // Cartão branco que sobe com um "pop".
  const topo = 240 + 150 * (1 - pop(progresso(u, 8.85, 9.25)))
  sombraSuave(ctx, paleta, true)
  ctx.fillStyle = paleta.superficie
  retangulo(ctx, 60, topo, 780, 520, 44)
  ctx.fill()
  sombraSuave(ctx, paleta, false)

  // Anel que "pulsa" em volta do check no fim (um traço fino, sem brilho).
  const centroX = 200
  const centroY = topo + 260
  const pulso = progresso(u, 9.55, 9.95)
  if (pulso > 0 && pulso < 1) {
    ctx.strokeStyle = paleta.verde
    ctx.lineWidth = 7 * (1 - pulso) + 1
    ctx.beginPath()
    ctx.arc(centroX, centroY, 100 + 28 * saida(pulso), 0, Math.PI * 2)
    ctx.stroke()
  }

  // Check verde: o círculo nasce em pop e o traço se desenha.
  const escalaDoCirculo = pop(progresso(u, 9.05, 9.35))
  if (escalaDoCirculo > 0) {
    ctx.save()
    crescerDe(ctx, escalaDoCirculo, centroX, centroY)
    circuloComCheck(ctx, centroX, centroY, 100, paleta.verde, paleta.textoInverso, suaveNosDois(progresso(u, 9.2, 9.45)))
    ctx.restore()
  }

  linhaQueSobe(ctx, 'WhatsApp', 330, topo + 250, 9.2, 9.5, u, paleta)
  linhaQueSobe(ctx, 'confirmado', 330, topo + 322, 9.3, 9.6, u, paleta)
  desenharBotaoPronto(ctx, paleta, 330, topo + 382, u)

  ctx.restore()
}
