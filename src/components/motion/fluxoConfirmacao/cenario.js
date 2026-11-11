// =============================================================================
// CENÁRIO: sol, nuvens, casinhas do bairro, ondas do mar e areia da praia.
// É o fundo por onde o envelope viaja (de 4,5 s a 7 s) e onde a equipe aparece.
//
// Tudo é desenhado "do mundo": o mundo anda para a esquerda quando a câmera
// avança. As camadas mais longe andam mais devagar (paralaxe) e dão profundidade.
// As casas são sorteadas com SEMENTE FIXA: sempre as mesmas, em todo quadro.
// =============================================================================

import { ALTURA, geradorComSemente } from './linhaDoTempo.js'

// Sorteia uma fileira de casas (feito uma vez só, quando o arquivo carrega).
// Recebe a semente, onde a fileira começa e termina (x do mundo), os limites de
// largura e de altura de cada casa e a folga máxima entre uma e outra.
// Devolve a lista de casas { x, largura, altura, cor, telhado, janelas, ... }.
function criarCasas(semente, inicio, fim, largura, altura, folgaMaxima) {
  const sorteio = geradorComSemente(semente)
  const casas = []
  let x = inicio

  while (x < fim) {
    const larguraDaCasa = largura[0] + sorteio() * (largura[1] - largura[0])
    casas.push({
      x,
      largura: larguraDaCasa,
      altura: altura[0] + sorteio() * (altura[1] - altura[0]),
      cor: Math.floor(sorteio() * 5),
      telhado: Math.floor(sorteio() * 4),
      colunas: 2 + Math.floor(sorteio() * 2),
      linhas: 1 + Math.floor(sorteio() * 3),
      porta: sorteio(),
    })
    x += larguraDaCasa + 6 + sorteio() * folgaMaxima
  }

  return casas
}

// As fileiras de casas de cada formato (sorteadas uma vez e guardadas, sempre iguais).
// As casas ficam fora do palco no começo (x maior que a largura) e entram com a câmera.
const CASAS_POR_FORMATO = new Map()

// Devolve as casas de fundo e da frente do formato (cria na primeira vez).
// Recebe o formato. Devolve { fundo, frente }.
function casasDoFormato(formato) {
  if (!CASAS_POR_FORMATO.has(formato.nome)) {
    const { largura, distancia } = formato
    CASAS_POR_FORMATO.set(formato.nome, {
      fundo: criarCasas(11, largura + 100, 0.55 * distancia + largura + 220, [80, 140], [90, 180], 28),
      frente: criarCasas(29, largura + 50, 0.8 * distancia + largura + 170, [112, 170], [130, 230], 40),
    })
  }

  return CASAS_POR_FORMATO.get(formato.nome)
}

// Desenha uma casinha: corpo, telhado (4 formatos), janelas e porta.
// Recebe o ctx, a casa sorteada, o x na tela, a linha do chão, as cores (corpo e telhado)
// e se as janelas são bem claras (casas da frente).
// Não devolve valor.
function desenharCasa(ctx, casa, xTela, chao, cores, janelasClaras, paleta) {
  const { largura, altura } = casa
  const topo = chao - altura
  const k = 0.72

  ctx.fillStyle = cores.corpo
  if (casa.telhado === 2) {
    ctx.beginPath()
    ctx.roundRect(xTela, topo, largura, altura, [largura / 2, largura / 2, 0, 0])
    ctx.fill()
  } else {
    ctx.fillRect(xTela, topo, largura, altura)
  }

  ctx.fillStyle = cores.telhado
  if (casa.telhado === 0) {
    ctx.fillRect(xTela - 5, topo - 11, largura + 10, 14)
  } else if (casa.telhado === 1) {
    ctx.beginPath()
    ctx.moveTo(xTela - 6, topo)
    ctx.lineTo(xTela + largura / 2, topo - largura * 0.32)
    ctx.lineTo(xTela + largura + 6, topo)
    ctx.closePath()
    ctx.fill()
  } else if (casa.telhado === 3) {
    ctx.beginPath()
    ctx.moveTo(xTela - 4, topo)
    ctx.lineTo(xTela + largura + 4, topo)
    ctx.lineTo(xTela + largura + 4, topo - 26)
    ctx.closePath()
    ctx.fill()
  }

  // Janelas em grade.
  ctx.fillStyle = janelasClaras ? paleta.espuma : paleta.nuvem
  const passoX = largura / (casa.colunas + 1)
  const passoY = (altura - 50) / (casa.linhas + 0.4)
  for (let i = 0; i < casa.colunas; i++) {
    for (let j = 0; j < casa.linhas; j++) {
      ctx.beginPath()
      ctx.roundRect(xTela + passoX * (i + 1) - 10 * k * 1.4, topo + 18 + passoY * j, 20 * k * 1.4, 26 * k * 1.3, 6)
      ctx.fill()
    }
  }

  // Porta.
  ctx.fillStyle = cores.telhado
  ctx.beginPath()
  ctx.roundRect(xTela + largura * (0.25 + casa.porta * 0.4), chao - 42, 26, 42, [13, 13, 0, 0])
  ctx.fill()
}

// Sol, nuvens e as duas fileiras de casas, cada uma com sua paralaxe.
// Recebe o ctx, o segundo t, a posição da câmera, a paleta e o formato.
// Não devolve valor.
export function desenharFundo(ctx, t, camera, paleta, formato) {
  // Sol (anda bem devagar: está longe).
  ctx.fillStyle = paleta.sol
  ctx.beginPath()
  ctx.arc(formato.solX - 0.2 * camera, 150, 85, 0, Math.PI * 2)
  ctx.fill()

  // Nuvens (derivam um pouquinho com o tempo, mesmo com a câmera parada).
  ctx.fillStyle = paleta.nuvem
  for (const [p, y, s] of formato.nuvens) {
    const x = p - 0.35 * camera + t * 10
    ctx.beginPath()
    ctx.roundRect(x, y, 170 * s, 42 * s, 21 * s)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(x + 36 * s, y - 26 * s, 90 * s, 52 * s, 26 * s)
    ctx.fill()
  }

  // Casas do fundo (paralaxe .55) e da frente (paralaxe .8): só desenha as que aparecem.
  const casas = casasDoFormato(formato)

  for (const casa of casas.fundo) {
    const x = casa.x - 0.55 * camera
    if (x < formato.largura + 20 && x + casa.largura > -20) {
      desenharCasa(ctx, casa, x, 640, paleta.casasFundo[casa.cor], false, paleta)
    }
  }

  for (const casa of casas.frente) {
    const x = casa.x - 0.8 * camera
    if (x < formato.largura + 20 && x + casa.largura > -20) {
      desenharCasa(ctx, casa, x, 722, paleta.casasFrente[casa.cor], true, paleta)
    }
  }
}

// Uma faixa de onda: preenche do alto da onda até o fim do palco.
// Recebe o ctx, a largura do palco, o x da câmera, o tempo, a altura média, as duas ondulações
// (amplitude, comprimento, velocidade) e a cor.
// Não devolve valor.
function faixaDeOnda(ctx, largura, camera, t, alturaMedia, onda1, onda2, cor) {
  ctx.fillStyle = cor
  ctx.beginPath()
  ctx.moveTo(-30, ALTURA)
  for (let x = -30; x <= largura + 40; x += 14) {
    const mundoX = x + camera
    const y =
      alturaMedia +
      onda1.amplitude * Math.sin(mundoX / onda1.comprimento + t * onda1.velocidade) +
      onda2.amplitude * Math.sin(mundoX / onda2.comprimento - t * onda2.velocidade)
    ctx.lineTo(x, y)
  }
  ctx.lineTo(largura + 40, ALTURA)
  ctx.closePath()
  ctx.fill()
}

// Mar (três faixas de onda), areia e a linha de espuma.
// O mar "entra" pela direita com uma borda ondulada quando a câmera avança.
// Recebe o ctx, o segundo t, a posição da câmera, a paleta e o formato.
// Não devolve valor.
export function desenharChao(ctx, t, camera, paleta, formato) {
  const largura = formato.largura
  const borda = (y) => formato.bordaDoMar + 30 * Math.sin(y / 110) - camera

  if (borda(0) > largura + 60) {
    return
  }

  ctx.save()
  ctx.beginPath()
  for (let y = 0; y <= ALTURA; y += 20) {
    if (y === 0) ctx.moveTo(borda(y), y)
    else ctx.lineTo(borda(y), y)
  }
  ctx.lineTo(largura + 60, ALTURA)
  ctx.lineTo(largura + 60, 0)
  ctx.closePath()
  ctx.clip()

  faixaDeOnda(ctx, largura, camera, t, 742, { amplitude: 9, comprimento: 120, velocidade: 1.3 }, { amplitude: 4, comprimento: 56, velocidade: 1.9 }, paleta.mar1)
  faixaDeOnda(ctx, largura, camera, t, 778, { amplitude: 10, comprimento: 150, velocidade: -1.1 }, { amplitude: 5, comprimento: 72, velocidade: 1.6 }, paleta.mar2)
  faixaDeOnda(ctx, largura, camera, t, 814, { amplitude: 9, comprimento: 110, velocidade: 1.5 }, { amplitude: 4, comprimento: 50, velocidade: -2.1 }, paleta.mar3)

  // Areia: o topo ondula devagar, como a água indo e vindo.
  const topoDaAreia = (x) => 858 + 8 * Math.sin((x + camera) / 170 + t * 0.9) + 4 * Math.sin((x + camera) / 66 - t * 1.4)
  ctx.fillStyle = paleta.areia
  ctx.beginPath()
  ctx.moveTo(-30, ALTURA)
  for (let x = -30; x <= largura + 40; x += 14) ctx.lineTo(x, topoDaAreia(x))
  ctx.lineTo(largura + 40, ALTURA)
  ctx.closePath()
  ctx.fill()

  // Espuma (uma linha clara na beira da areia).
  ctx.strokeStyle = paleta.espuma
  ctx.lineWidth = 9
  ctx.lineJoin = 'round'
  ctx.beginPath()
  for (let x = -30; x <= largura + 40; x += 14) {
    const y = topoDaAreia(x) - 2
    if (x === -30) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.restore()
}
