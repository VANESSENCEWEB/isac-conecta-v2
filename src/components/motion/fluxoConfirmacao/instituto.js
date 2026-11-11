// =============================================================================
// CENA 4 (5 a 9,5 s): o cartão do Instituto ISAC.
// É o destino da mensagem. O cartão entra com a câmera (como um prédio no fim do
// caminho) e, quando o envelope chega (7,1 s), a história é:
//   7,4–7,8   o envelope cai na caixa de entrada e vira a mensagem recebida
//   7,8–8,15  a mensagem aparece, com o código 482913
//   8,15–8,75 o Instituto "confere o código" (barra de progresso)
//   8,75–9,1  o carimbo "CÓDIGO CONFERIDO" bate na mensagem
//   9,1–9,5   o carimbo sai e a barra cresce e vira o selo "Verificado pelo ISAC"
// Tudo é função do tempo (sem estado guardado entre quadros).
// =============================================================================

import { circuloComCheck, crescerDe, escrever, iconeWhatsapp, retangulo, sombraSuave } from './desenhosBase.js'
import { interpolar, pop, progresso, saida, suaveNosDois } from './linhaDoTempo.js'

// Onde o cartão fica: 760 de largura, pousado na areia da praia.
export const CARTAO = { largura: 760, altura: 470, topo: 400 }

// A caixa de entrada (onde a mensagem cai), em coordenadas do cartão.
// iconeX/iconeY/iconeRaio: o ícone do WhatsApp dentro da mensagem.
export const CAIXA = { x: 40, y: 180, largura: 680, altura: 120, iconeX: 96, iconeY: 60, iconeRaio: 32 }

// A faixa de status (barra e selo), em coordenadas do cartão: y do centro e altura final do selo.
export const STATUS = { centroY: 380, altura: 90 }

// Segundo em que cada etapa acontece.
const T = {
  cai: 7.8,
  textoAte: 8.15,
  conferirAte: 8.75,
  carimbo: 8.75,
  carimboAte: 8.95,
  selo: 9.1,
  seloAte: 9.4,
}

// Marca do Instituto: círculo verde com o prediozinho do logo (janelas e porta).
// Recebe o ctx, o centro (x, y), o raio e a paleta. Não devolve valor.
function desenharMarca(ctx, x, y, raio, paleta) {
  ctx.fillStyle = paleta.verde
  ctx.beginPath()
  ctx.arc(x, y, raio, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = paleta.textoInverso
  retangulo(ctx, x - 14, y - 22, 28, 44, 4)
  ctx.fill()

  ctx.fillStyle = paleta.verde
  for (const dx of [-8, 3]) {
    for (const dy of [-16, -4]) {
      ctx.fillRect(x + dx, y + dy, 6, 6)
    }
  }
  ctx.fillRect(x - 4, y + 10, 8, 12)
}

// Cabeçalho do cartão: marca, "ISAC" e o nome completo do Instituto.
// Recebe o ctx, a paleta e o segundo t (o selo de verificado aparece na marca no fim).
// Não devolve valor.
function desenharCabecalho(ctx, paleta, t) {
  desenharMarca(ctx, 76, 64, 40, paleta)
  escrever(ctx, 'ISAC', 138, 66, `800 46px ${paleta.fonteTitulo}`, paleta.verde)
  escrever(ctx, 'Instituto Social e Ambiental do Cabo', 138, 100, `500 20px ${paleta.fonteTexto}`, paleta.textoMudo)

  ctx.strokeStyle = paleta.borda
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, 132)
  ctx.lineTo(CARTAO.largura, 132)
  ctx.stroke()

  // Selinho verde de "verificado" na marca.
  const escala = pop(progresso(t, T.selo, T.selo + 0.3))
  if (escala > 0.01) {
    ctx.save()
    crescerDe(ctx, escala, 108, 98)
    ctx.fillStyle = paleta.superficie
    ctx.beginPath()
    ctx.arc(108, 98, 22, 0, Math.PI * 2)
    ctx.fill()
    circuloComCheck(ctx, 108, 98, 17, paleta.verde, paleta.textoInverso, 1)
    ctx.restore()
  }
}

// Espaço vazio da caixa de entrada (tracejado), antes da mensagem chegar.
// Recebe o ctx e a paleta. Não devolve valor.
function desenharCaixaVazia(ctx, paleta) {
  ctx.save()
  ctx.strokeStyle = paleta.areiaEscura
  ctx.lineWidth = 3
  ctx.setLineDash([10, 10])
  retangulo(ctx, CAIXA.x, CAIXA.y, CAIXA.largura, CAIXA.altura, 28)
  ctx.stroke()
  ctx.restore()
  escrever(ctx, 'Esperando um pedido…', CAIXA.x + CAIXA.largura / 2, CAIXA.y + 70, `500 21px ${paleta.fonteTexto}`, paleta.textoMudo, 'center')
}

// A mensagem recebida (balão verde com o ícone do WhatsApp, o texto e o código).
// O texto "aparece" por uma cortina que abre da esquerda para a direita.
// Recebe o ctx, a paleta e o segundo t. Não devolve valor.
function desenharMensagem(ctx, paleta, t) {
  ctx.fillStyle = paleta.balaoWhatsapp
  retangulo(ctx, CAIXA.x, CAIXA.y, CAIXA.largura, CAIXA.altura, 28)
  ctx.fill()
  ctx.strokeStyle = paleta.areiaEscura
  ctx.lineWidth = 4
  ctx.stroke()
  iconeWhatsapp(ctx, CAIXA.x + CAIXA.iconeX, CAIXA.y + CAIXA.iconeY, CAIXA.iconeRaio, paleta.whatsapp, paleta.textoInverso)

  const aberto = suaveNosDois(progresso(t, T.cai, T.textoAte))
  ctx.save()
  ctx.beginPath()
  ctx.rect(CAIXA.x + 130, CAIXA.y, (CAIXA.largura - 130) * aberto, CAIXA.altura)
  ctx.clip()
  const esquerda = CAIXA.x + 150
  escrever(ctx, 'Olá, ISAC! Quero confirmar meu WhatsApp.', esquerda, CAIXA.y + 46, `500 22px ${paleta.fonteTexto}`, paleta.tinta)
  escrever(ctx, 'Meu código é', esquerda, CAIXA.y + 94, `500 22px ${paleta.fonteTexto}`, paleta.tinta)
  ctx.font = `500 22px ${paleta.fonteTexto}`
  const larguraDoRotulo = ctx.measureText('Meu código é').width
  escrever(ctx, '482913', esquerda + larguraDoRotulo + 14, CAIXA.y + 98, `800 42px ${paleta.fonteTitulo}`, paleta.verde)
  ctx.restore()
}

// Faixa de status: "Conferindo o código…" com barra de progresso, que depois
// cresce e vira o selo verde "Verificado pelo ISAC".
// Recebe o ctx, a paleta e o segundo t. Não devolve valor.
function desenharStatus(ctx, paleta, t) {
  const cresce = suaveNosDois(progresso(t, T.selo, T.seloAte))
  const x = CAIXA.x
  const largura = CAIXA.largura

  if (t < T.seloAte) {
    escrever(ctx, 'Conferindo o código…', x, 352, `700 19px ${paleta.fonteTexto}`, paleta.textoMudo)
  }

  // Trilho e preenchimento da barra (ou o selo, quando já está crescendo).
  const altura = interpolar(16, STATUS.altura, cresce)
  const topo = STATUS.centroY - altura / 2
  ctx.fillStyle = paleta.borda
  retangulo(ctx, x, topo, largura, altura, Math.min(altura / 2, 30))
  ctx.fill()

  const cheio = suaveNosDois(progresso(t, T.textoAte, T.conferirAte))
  ctx.fillStyle = paleta.verde
  retangulo(ctx, x, topo, Math.max(largura * cheio, altura), altura, Math.min(altura / 2, 30))
  ctx.fill()

  if (cresce < 0.55) {
    return
  }

  circuloComCheck(ctx, x + 56, STATUS.centroY, 28, paleta.textoInverso, paleta.verde, suaveNosDois(progresso(t, T.selo + 0.15, T.seloAte)))

  ctx.save()
  ctx.beginPath()
  ctx.rect(x + 100, topo, (largura - 100) * suaveNosDois(progresso(t, T.selo + 0.15, T.seloAte + 0.2)), altura)
  ctx.clip()
  escrever(ctx, 'Verificado pelo ISAC', x + 104, STATUS.centroY + 12, `800 34px ${paleta.fonteTitulo}`, paleta.textoInverso)
  ctx.restore()
}

// Carimbo "CÓDIGO CONFERIDO": cai de cima (grande) e bate na mensagem (tamanho normal).
// Recebe o ctx, a paleta e o segundo t. Não devolve valor.
function desenharCarimbo(ctx, paleta, t) {
  if (t < T.carimbo) {
    return
  }

  const bate = saida(progresso(t, T.carimbo, T.carimboAte))
  // Quando o selo "Verificado" começa a crescer, o carimbo encolhe e sai de cena.
  const sai = 1 - suaveNosDois(progresso(t, T.selo, T.selo + 0.25))
  if (sai <= 0.01) {
    return
  }

  const escala = interpolar(1.8, 1, bate) * sai

  ctx.save()
  ctx.translate(566, 326)
  ctx.rotate(-0.07)
  ctx.scale(escala, escala)
  ctx.globalAlpha = 0.35 + 0.65 * bate
  ctx.fillStyle = paleta.superficie
  retangulo(ctx, -158, -29, 316, 58, 15)
  ctx.fill()
  ctx.strokeStyle = paleta.verde
  ctx.lineWidth = 4.5
  ctx.stroke()
  ctx.save()
  ctx.letterSpacing = '2px'
  escrever(ctx, 'CÓDIGO CONFERIDO', 0, 9, `800 24px ${paleta.fonteTexto}`, paleta.verde, 'center')
  ctx.restore()
  ctx.restore()
}

// Desenha o cartão do Instituto inteiro. Fica no "mundo": sai do canto direito com a câmera.
// Recebe o ctx, o segundo t, a posição da câmera, a paleta e o formato. Não devolve valor.
export function desenharInstituto(ctx, t, camera, paleta, formato) {
  if (t < 4.5) {
    return
  }

  const esquerda = formato.destino - camera - CARTAO.largura / 2
  if (esquerda > formato.largura + 40) {
    return
  }

  ctx.save()
  ctx.translate(esquerda, CARTAO.topo)

  sombraSuave(ctx, paleta, true)
  ctx.fillStyle = paleta.superficie
  retangulo(ctx, 0, 0, CARTAO.largura, CARTAO.altura, 40)
  ctx.fill()
  sombraSuave(ctx, paleta, false)

  desenharCabecalho(ctx, paleta, t)
  escrever(ctx, 'PEDIDOS DE CONFIRMAÇÃO', CAIXA.x, 168, `700 17px ${paleta.fonteTexto}`, paleta.textoMudo)

  if (t < T.cai) {
    desenharCaixaVazia(ctx, paleta)
  } else {
    desenharMensagem(ctx, paleta, t)
    desenharStatus(ctx, paleta, t)
    desenharCarimbo(ctx, paleta, t)
  }

  ctx.restore()
}
