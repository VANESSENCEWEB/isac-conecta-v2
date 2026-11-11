// =============================================================================
// DESENHAR UM QUADRO
// Esta é a função central do motion: dado o segundo t, pinta o palco inteiro.
//   • É PURA: o mesmo t sempre dá o mesmo desenho.
//   • Não guarda nada de um quadro para o outro.
//   • Não usa setTimeout, requestAnimationFrame nem Math.random (o relógio fica no
//     componente FluxoConfirmacao.jsx; o "sorteio" das casas usa semente fixa).
// Assim dá para pausar, voltar, pular e redimensionar sem a animação "quebrar".
// =============================================================================

import { desenharFundo, desenharChao } from './cenario.js'
import { desenharCelular } from './celular.js'
import { desenharCaminho, desenharEnvelope, desenharRastro } from './envelope.js'
import { desenharEquipe } from './equipe.js'
import { desenharSucesso } from './sucesso.js'
import { ALTURA, LARGURA, posicaoDaCamera } from './linhaDoTempo.js'

// Pinta o quadro do segundo t.
// Recebe o ctx (já escalado para a medida lógica 900 × 1000), o segundo da história (0 a 10)
// e a paleta de cores (veja paleta.js).
// Não devolve valor: o resultado aparece no canvas.
export function desenharQuadro(ctx, t, paleta) {
  const camera = posicaoDaCamera(t)

  // Começa sempre do zero: limpa o palco e repõe os padrões do canvas.
  ctx.globalAlpha = 1
  ctx.fillStyle = paleta.fundo
  ctx.fillRect(0, 0, LARGURA, ALTURA)

  desenharFundo(ctx, t, camera, paleta)
  desenharChao(ctx, t, camera, paleta)

  // O celular vive no "mundo": sai pela esquerda quando a câmera avança.
  if (camera < LARGURA) {
    ctx.save()
    ctx.translate(-camera, 0)
    desenharCelular(ctx, t, paleta)
    ctx.restore()
  }

  desenharCaminho(ctx, t, camera, paleta)
  desenharEquipe(ctx, t, camera, paleta)
  desenharRastro(ctx, t, camera, paleta)
  desenharEnvelope(ctx, t, paleta)
  desenharSucesso(ctx, t, paleta)
}
