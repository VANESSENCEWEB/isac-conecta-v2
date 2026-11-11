// =============================================================================
// CENA 1 (0 a 2 s): o celular com a conversa do WhatsApp.
// A pessoa digita a mensagem com o código, toca em enviar e o balão aparece (✓✓).
// A mensagem é a mesma que o app monta de verdade na tela "Confirmar telefone".
// O código 482913 é só um exemplo (não é de ninguém).
// =============================================================================

import { crescerDe, duploCheck, escrever, iconeWhatsapp, retangulo, sombraSuave } from './desenhosBase.js'
import { pop, progresso, saida, triangulo } from './linhaDoTempo.js'

const MENSAGEM = 'Olá, ISAC! Quero confirmar meu WhatsApp. Meu código é 482913.'

// Onde o balão enviado fica na conversa (centro) e o tamanho dele.
export const BALAO = { x: 456, y: 348, largura: 352, altura: 196 }

// Desenha o conteúdo do balão de mensagem enviada, centrado na origem (0, 0).
// Também é usado pelo envelope, que "nasce" desse balão (por isso fica exportado).
// Recebe o ctx, a paleta, a largura, a altura, a cor de fundo e a escala do texto (0 a 1):
// com 0 só aparece o balão vazio.
// Não devolve valor.
export function desenharBalaoEnviado(ctx, paleta, largura, altura, fundo, escalaDoTexto) {
  ctx.fillStyle = fundo
  retangulo(ctx, -largura / 2, -altura / 2, largura, altura, 24)
  ctx.fill()

  if (escalaDoTexto <= 0.02) {
    return
  }

  ctx.save()
  ctx.scale(escalaDoTexto, escalaDoTexto)
  const esquerda = -BALAO.largura / 2 + 22
  const base = -BALAO.altura / 2
  escrever(ctx, 'Olá, ISAC! Quero confirmar', esquerda, base + 44, `500 22px ${paleta.fonteTexto}`, paleta.tinta)
  escrever(ctx, 'meu WhatsApp. Meu código é', esquerda, base + 74, `500 22px ${paleta.fonteTexto}`, paleta.tinta)
  escrever(ctx, '482913', esquerda, base + 124, `800 44px ${paleta.fonteTitulo}`, paleta.verde)
  escrever(ctx, '09:41', BALAO.largura / 2 - 74, BALAO.altura / 2 - 22, `500 16px ${paleta.fonteTexto}`, paleta.textoMudo, 'right')
  duploCheck(ctx, BALAO.largura / 2 - 62, BALAO.altura / 2 - 28, paleta.whatsapp)
  ctx.restore()
}

// Barra de digitar, no pé do celular: o texto "cresce" letra a letra e some ao enviar.
// Recebe o ctx, a paleta e o segundo t. Não devolve valor.
function desenharBarraDeDigitar(ctx, paleta, t) {
  ctx.fillStyle = paleta.superficie
  retangulo(ctx, 268, 822, 306, 54, 27)
  ctx.fill()

  const letras = Math.floor(MENSAGEM.length * progresso(t, 0.3, 1.15))

  if (t < 1.3 && letras > 0) {
    const digitado = MENSAGEM.slice(0, letras)
    ctx.save()
    retangulo(ctx, 284, 822, 276, 54, 0)
    ctx.clip()
    ctx.font = `500 20px ${paleta.fonteTexto}`
    // Quando o texto passa da barra, mostra o final (como num celular de verdade).
    const passou = ctx.measureText(digitado).width > 270
    escrever(ctx, digitado, passou ? 558 : 286, 856, `500 20px ${paleta.fonteTexto}`, paleta.tinta, passou ? 'right' : 'left')
    ctx.restore()
  } else {
    escrever(ctx, 'Mensagem', 288, 856, `500 20px ${paleta.fonteTexto}`, paleta.textoMudo)
  }

  // Botão de enviar: dá um "apertão" quando a mensagem sai.
  const aperto = 1 - 0.16 * triangulo(progresso(t, 1.2, 1.4))
  ctx.save()
  crescerDe(ctx, aperto, 612, 849)
  ctx.fillStyle = paleta.whatsapp
  ctx.beginPath()
  ctx.arc(612, 849, 27, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = paleta.textoInverso
  ctx.beginPath()
  ctx.moveTo(602, 838)
  ctx.lineTo(626, 849)
  ctx.lineTo(602, 860)
  ctx.lineTo(606, 849)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

// Desenha o celular inteiro (corpo, cabeçalho do ISAC, conversa e barra de digitar).
// Recebe o ctx (já deslocado pela câmera), o segundo t e a paleta.
// Não devolve valor.
export function desenharCelular(ctx, t, paleta) {
  const sobe = 140 * (1 - saida(progresso(t, 0, 0.6)))

  ctx.save()
  ctx.translate(0, sobe)

  // Corpo do aparelho.
  sombraSuave(ctx, paleta, true)
  ctx.fillStyle = paleta.tinta
  retangulo(ctx, 240, 90, 420, 820, 60)
  ctx.fill()
  sombraSuave(ctx, paleta, false)

  // Tela (tudo que vem aqui dentro fica cortado nos cantos redondos).
  ctx.save()
  retangulo(ctx, 252, 102, 396, 796, 50)
  ctx.clip()
  ctx.fillStyle = paleta.borda
  ctx.fillRect(252, 102, 396, 796)

  // Cabeçalho da conversa com o ISAC.
  ctx.fillStyle = paleta.verde
  ctx.fillRect(252, 102, 396, 112)
  iconeWhatsapp(ctx, 314, 162, 31, paleta.superficie, paleta.whatsapp)
  escrever(ctx, 'ISAC Conecta', 360, 156, `800 27px ${paleta.fonteTitulo}`, paleta.textoInverso)
  escrever(ctx, 'WhatsApp do Instituto', 360, 184, `500 18px ${paleta.fonteTexto}`, paleta.balaoWhatsapp)

  // Balão da mensagem enviada: nasce pequeno no canto de baixo e cresce (pop).
  // Some da conversa quando o envelope sai (2 s).
  const escalaDoBalao = pop(progresso(t, 1.4, 1.7))
  if (t >= 1.4 && t < 2.0 && escalaDoBalao > 0) {
    ctx.save()
    crescerDe(ctx, escalaDoBalao, BALAO.x + BALAO.largura / 2, BALAO.y + BALAO.altura / 2)
    ctx.translate(BALAO.x, BALAO.y)
    desenharBalaoEnviado(ctx, paleta, BALAO.largura, BALAO.altura, paleta.balaoWhatsapp, 1)
    ctx.restore()
  }

  desenharBarraDeDigitar(ctx, paleta, t)
  ctx.restore() // fim da tela

  // Entalhe da câmera.
  ctx.fillStyle = paleta.tinta
  retangulo(ctx, 408, 114, 84, 22, 11)
  ctx.fill()
  ctx.restore()
}
