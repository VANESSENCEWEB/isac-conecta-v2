// =============================================================================
// FERRAMENTAS DE DESENHO (canvas) usadas por todas as partes do motion.
// Cada função recebe o "ctx" (a caneta do canvas) e desenha uma coisa pequena.
// Nenhuma cor é escrita aqui: as cores chegam prontas na "paleta" (veja paleta.js).
// =============================================================================

// Desenha o contorno de um retângulo de cantos redondos (depois é só dar fill ou stroke).
// Recebe o ctx, x, y, largura, altura e o raio dos cantos (número ou lista de 4).
// Não devolve valor.
export function retangulo(ctx, x, y, largura, altura, raio) {
  ctx.beginPath()
  ctx.roundRect(x, y, largura, altura, raio)
}

// Escreve um texto.
// Recebe o ctx, o texto, x, y (linha de base), a fonte (ex.: "700 24px DM Sans"),
// a cor e o alinhamento ("left", "center" ou "right").
// Não devolve valor.
export function escrever(ctx, texto, x, y, fonte, cor, alinhamento = 'left') {
  ctx.font = fonte
  ctx.fillStyle = cor
  ctx.textAlign = alinhamento
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(texto, x, y)
}

// Cresce (ou encolhe) tudo o que for desenhado depois, a partir de um ponto fixo.
// Serve para o efeito "pop": o balão nasce pequeno naquele canto e cresce.
// Recebe o ctx, a escala e o ponto fixo (ax, ay). Chame ctx.save() antes e ctx.restore() depois.
// Não devolve valor.
export function crescerDe(ctx, escala, ax, ay) {
  ctx.translate(ax, ay)
  ctx.scale(escala, escala)
  ctx.translate(-ax, -ay)
}

// Liga ou desliga a sombra suave (a mesma dos cartões do app).
// Recebe o ctx, a paleta e true/false. Não devolve valor.
export function sombraSuave(ctx, paleta, ligada) {
  if (ligada) {
    ctx.shadowColor = paleta.sombra
    ctx.shadowBlur = 40
    ctx.shadowOffsetY = 16
    return
  }

  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
}

// Mistura duas cores no formato #rrggbb. Serve para o balão ir virando envelope.
// Recebe a cor de saída, a de chegada e k (0 = só a primeira, 1 = só a segunda).
// Devolve a cor misturada como texto "rgb(r, g, b)".
export function misturarCores(corA, corB, k) {
  const a = Number.parseInt(corA.slice(1), 16)
  const b = Number.parseInt(corB.slice(1), 16)
  const canal = (deslocamento) => {
    const de = (a >> deslocamento) & 255
    const para = (b >> deslocamento) & 255
    return Math.round(de + (para - de) * k)
  }
  return `rgb(${canal(16)}, ${canal(8)}, ${canal(0)})`
}

// Ícone de conversa do WhatsApp: círculo, balão com rabinho e o fone dentro.
// Recebe o ctx, o centro (x, y), o raio e as cores do fundo e do desenho.
// Não devolve valor.
export function iconeWhatsapp(ctx, x, y, raio, corFundo, corDesenho) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(raio / 50, raio / 50)

  ctx.fillStyle = corFundo
  ctx.beginPath()
  ctx.arc(0, 0, 50, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = corDesenho
  ctx.fillStyle = corDesenho
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.arc(0, -2, 27, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(-22, 18)
  ctx.lineTo(-36, 40)
  ctx.lineTo(-8, 28)
  ctx.closePath()
  ctx.fill()

  ctx.lineWidth = 9
  ctx.beginPath()
  ctx.moveTo(-11, -12)
  ctx.quadraticCurveTo(-13, 7, 10, 11)
  ctx.stroke()
  ctx.restore()
}

// Os dois tracinhos de "mensagem entregue" (✓✓).
// Recebe o ctx, a posição (x, y) do começo e a cor. Não devolve valor.
export function duploCheck(ctx, x, y, cor) {
  ctx.save()
  ctx.strokeStyle = cor
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + 6, y + 6)
  ctx.lineTo(x + 17, y - 7)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x + 10, y + 2)
  ctx.lineTo(x + 14, y + 6)
  ctx.lineTo(x + 25, y - 7)
  ctx.stroke()
  ctx.restore()
}

// Um check grande (✓) dentro de um círculo cheio.
// Recebe o ctx, o centro (x, y), o raio, a cor do círculo, a cor do check e
// quanto do traço já foi desenhado (0 a 1), para o check "se desenhar".
// Não devolve valor.
export function circuloComCheck(ctx, x, y, raio, corCirculo, corCheck, tracado = 1) {
  ctx.fillStyle = corCirculo
  ctx.beginPath()
  ctx.arc(x, y, raio, 0, Math.PI * 2)
  ctx.fill()

  // O check tem dois segmentos; "tracado" diz até onde a caneta já foi.
  const k = raio / 150
  const pontos = [
    [-62 * k, 6 * k],
    [-18 * k, 52 * k],
    [66 * k, -48 * k],
  ]
  const comprimento1 = Math.hypot(pontos[1][0] - pontos[0][0], pontos[1][1] - pontos[0][1])
  const comprimento2 = Math.hypot(pontos[2][0] - pontos[1][0], pontos[2][1] - pontos[1][1])
  const andado = tracado * (comprimento1 + comprimento2)

  if (andado <= 0) {
    return
  }

  ctx.strokeStyle = corCheck
  ctx.lineWidth = 28 * k
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x + pontos[0][0], y + pontos[0][1])

  const a = Math.min(andado, comprimento1) / comprimento1
  ctx.lineTo(x + pontos[0][0] + (pontos[1][0] - pontos[0][0]) * a, y + pontos[0][1] + (pontos[1][1] - pontos[0][1]) * a)

  if (andado > comprimento1) {
    const b = (andado - comprimento1) / comprimento2
    ctx.lineTo(x + pontos[1][0] + (pontos[2][0] - pontos[1][0]) * b, y + pontos[1][1] + (pontos[2][1] - pontos[1][1]) * b)
  }

  ctx.stroke()
}
