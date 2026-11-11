// =============================================================================
// CENAS 2 e 3 (2 a 7 s): a mensagem vira um envelope com o ícone do WhatsApp,
// sai voando do celular com um rastro e viaja por um caminho pontilhado que passa
// pelas casinhas do bairro. Aos 7 s ele chega na equipe e se abre.
// =============================================================================

import { BALAO, desenharBalaoEnviado } from './celular.js'
import { circuloComCheck, crescerDe, iconeWhatsapp, misturarCores, retangulo } from './desenhosBase.js'
import {
  DISTANCIA_CAMERA,
  ESTACOES,
  LARGURA,
  alturaDoCaminho,
  degrau,
  interpolar,
  posicaoDoEnvelope,
  pop,
  progresso,
  suaveNosDois,
} from './linhaDoTempo.js'

// Tamanho do envelope pronto.
const ENVELOPE = { largura: 230, altura: 160 }

// Desenha o envelope (corpo, aba e ícone), centrado na origem.
// Recebe o ctx, a paleta, a largura e a altura, a cor do corpo, a escala do texto do balão
// (1 = ainda é o balão, 0 = já é só o envelope), a escala do ícone, a aba
// (1 = fechada, -1 = aberta para cima) e se a aba já deve ser desenhada.
// Não devolve valor.
function desenharCorpoDoEnvelope(ctx, paleta, { largura, altura, fundo, escalaDoTexto, escalaDoIcone, aba, mostrarAba }) {
  desenharBalaoEnviado(ctx, paleta, largura, altura, fundo, escalaDoTexto)
  ctx.strokeStyle = paleta.areiaEscura
  ctx.lineWidth = 4
  retangulo(ctx, -largura / 2, -altura / 2, largura, altura, 24)
  ctx.stroke()

  if (mostrarAba) {
    ctx.save()
    ctx.translate(0, -altura / 2)
    ctx.scale(1, aba)
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(-largura / 2 + 12, 0)
    ctx.lineTo(largura / 2 - 12, 0)
    ctx.lineTo(0, altura * 0.52)
    ctx.closePath()
    ctx.fillStyle = paleta.fundo
    ctx.fill()
    ctx.strokeStyle = paleta.areiaEscura
    ctx.stroke()
    ctx.restore()
  }

  if (escalaDoIcone > 0.01) {
    iconeWhatsapp(ctx, 0, altura * 0.1, 44 * escalaDoIcone, paleta.whatsapp, paleta.textoInverso)
  }
}

// Calcula como o envelope está em cada instante antes de sair voando (2 s a 3 s):
// o balão levanta, encolhe virando envelope, a aba fecha e o ícone aparece.
// Recebe o segundo t e a paleta.
// Devolve { x, y, escala, giro, ...opções do corpo }.
function envelopeSendoEmpacotado(t, paleta) {
  const levanta = suaveNosDois(progresso(t, 2.0, 2.35))
  const vira = suaveNosDois(progresso(t, 2.35, 2.7))
  const aperto = 1 + 0.07 * Math.sin(Math.PI * progresso(t, 2.8, 3.0))

  return {
    x: interpolar(BALAO.x, 450, levanta),
    y: interpolar(BALAO.y, 400, levanta),
    escala: interpolar(1, 1.08, levanta) * aperto,
    giro: -0.1 * Math.sin(Math.PI * levanta),
    largura: interpolar(BALAO.largura, ENVELOPE.largura, vira),
    altura: interpolar(BALAO.altura, ENVELOPE.altura, vira),
    fundo: misturarCores(paleta.balaoWhatsapp, paleta.superficie, vira),
    escalaDoTexto: 1 - suaveNosDois(progresso(t, 2.35, 2.62)),
    escalaDoIcone: pop(progresso(t, 2.65, 2.95)),
    aba: -1 + 2 * suaveNosDois(progresso(t, 2.5, 2.8)),
    mostrarAba: t > 2.5,
  }
}

// O envelope já voando (a partir de 3 s): segue o caminho e inclina junto com a curva.
// Recebe o segundo t. Devolve { x, y, escala, giro, ...opções do corpo }.
function envelopeVoando(t, paleta) {
  const agora = posicaoDoEnvelope(t)
  const depois = posicaoDoEnvelope(t + 0.02)
  const antes = posicaoDoEnvelope(t - 0.02)
  const dx = depois.mundoX - antes.mundoX
  const dy = depois.y - antes.y
  // Perto do fim o envelope quase não anda: o fator abaixo evita um giro doido.
  const giro = Math.max(-0.4, Math.min(0.4, Math.atan2(dy, dx + 0.001) * 0.8 * Math.min(1, dx / 40) * degrau(3.0, 3.4, t)))

  return {
    x: agora.x,
    y: agora.y,
    escala: 1,
    giro,
    largura: ENVELOPE.largura,
    altura: ENVELOPE.altura,
    fundo: paleta.superficie,
    escalaDoTexto: 0,
    escalaDoIcone: 1,
    // A aba abre quando o envelope chega na equipe (7,1 s a 7,4 s).
    aba: 1 - 2 * suaveNosDois(progresso(t, 7.1, 7.4)),
    mostrarAba: true,
  }
}

// Desenha o envelope no palco (em coordenadas de tela, não do mundo).
// Recebe o ctx, o segundo t e a paleta. Não devolve valor.
export function desenharEnvelope(ctx, t, paleta) {
  if (t < 2.0) {
    return
  }

  const estado = t < 3.0 ? envelopeSendoEmpacotado(t, paleta) : envelopeVoando(t, paleta)

  ctx.save()
  ctx.translate(estado.x, estado.y)
  ctx.rotate(estado.giro)
  ctx.scale(estado.escala, estado.escala)
  desenharCorpoDoEnvelope(ctx, paleta, estado)

  // Ao abrir, um check salta de dentro do envelope.
  if (t > 7.3) {
    const tamanho = pop(progresso(t, 7.3, 7.6))
    ctx.save()
    ctx.translate(0, -estado.altura / 2 - 82 - (t > 7.6 ? 5 * Math.sin((t - 7.6) * 5) : 0))
    crescerDe(ctx, tamanho, 0, 0)
    circuloComCheck(ctx, 0, 0, 40, paleta.verde, paleta.textoInverso, 1)
    ctx.restore()
  }

  ctx.restore()
}

// O rastro: uma fita fina, verde clara, que acompanha as posições recentes do envelope.
// Como a fita usa as posições do mundo, ela se estica sozinha quando a câmera acelera.
// Recebe o ctx, o segundo t, a câmera e a paleta. Não devolve valor.
export function desenharRastro(ctx, t, camera, paleta) {
  if (t < 3.0) {
    return
  }

  const PONTOS = 18
  const INTERVALO = 0.028
  const pontos = []

  for (let k = 0; k <= PONTOS; k++) {
    const antes = posicaoDoEnvelope(Math.max(0, t - k * INTERVALO))
    pontos.push({ x: antes.mundoX - camera, y: antes.y })
  }

  const crescimento = degrau(3.0, 3.4, t)
  const espessura = (k) => 22 * Math.pow(1 - k / PONTOS, 1.3) * crescimento

  ctx.save()
  ctx.globalAlpha = 0.22
  ctx.fillStyle = paleta.whatsapp
  ctx.beginPath()
  pontos.forEach((ponto, k) => {
    const y = ponto.y - espessura(k) / 2
    if (k === 0) ctx.moveTo(ponto.x, y)
    else ctx.lineTo(ponto.x, y)
  })
  for (let k = PONTOS; k >= 0; k--) {
    ctx.lineTo(pontos[k].x, pontos[k].y + espessura(k) / 2)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

// O caminho pontilhado e as casinhas (estações) por onde o envelope passa.
// Os pontos que ficaram para trás ficam verdes; cada estação acende e solta um anel.
// Recebe o ctx, o segundo t, a câmera e a paleta. Não devolve valor.
export function desenharCaminho(ctx, t, camera, paleta) {
  if (t < 2.8 || t > 9.0) {
    return
  }

  const envelope = posicaoDoEnvelope(t)

  for (let mundoX = 950; mundoX <= DISTANCIA_CAMERA + 520; mundoX += 24) {
    const x = mundoX - camera
    if (x < -20 || x > LARGURA + 20) continue
    ctx.fillStyle = mundoX < envelope.mundoX ? paleta.whatsapp : paleta.areiaEscura
    ctx.beginPath()
    ctx.arc(x, alturaDoCaminho(mundoX), 4, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const mundoX of ESTACOES) {
    const x = mundoX - camera
    if (x < -100 || x > LARGURA + 100) continue

    const y = alturaDoCaminho(mundoX)
    const distancia = envelope.mundoX - mundoX
    const passou = distancia > 0

    ctx.fillStyle = passou ? paleta.whatsapp : paleta.superficie
    ctx.strokeStyle = passou ? paleta.whatsapp : paleta.areiaEscura
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(x, y, 21, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Casinha dentro da estação.
    ctx.fillStyle = passou ? paleta.textoInverso : paleta.areiaEscura
    ctx.beginPath()
    ctx.moveTo(x - 10, y + 2)
    ctx.lineTo(x, y - 9)
    ctx.lineTo(x + 10, y + 2)
    ctx.closePath()
    ctx.fill()
    ctx.fillRect(x - 6.5, y, 13, 9)

    // Anel que se abre quando o envelope passa.
    if (passou && distancia < 560) {
      const k = distancia / 560
      ctx.strokeStyle = paleta.whatsapp
      ctx.lineWidth = 5 * (1 - k) + 1
      ctx.beginPath()
      ctx.arc(x, y, 21 + 64 * (1 - Math.pow(1 - k, 3)), 0, Math.PI * 2)
      ctx.stroke()
    }
  }
}
