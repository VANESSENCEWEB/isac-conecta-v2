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
import { desenharInstituto } from './instituto.js'
import { desenharSucesso } from './sucesso.js'
import { ALTURA, FORMATO_RETRATO, posicaoDaCamera } from './linhaDoTempo.js'

// Pinta o quadro do segundo t.
// Recebe o ctx (já escalado para a medida lógica do formato), o segundo da história (0 a 11,2),
// a paleta de cores (veja paleta.js) e o formato (retrato ou largo, veja linhaDoTempo.js).
// Não devolve valor: o resultado aparece no canvas.
export function desenharQuadro(ctx, t, paleta, formato = FORMATO_RETRATO) {
  const camera = posicaoDaCamera(t, formato)

  // Começa sempre do zero: limpa o palco e repõe os padrões do canvas.
  ctx.globalAlpha = 1
  ctx.fillStyle = paleta.fundo
  ctx.fillRect(0, 0, formato.largura, ALTURA)

  desenharFundo(ctx, t, camera, paleta, formato)
  desenharChao(ctx, t, camera, paleta, formato)

  // O celular vive no "mundo": sai pela esquerda quando a câmera avança.
  if (camera < formato.largura + formato.deslocamento) {
    ctx.save()
    ctx.translate(formato.deslocamento - camera, 0)
    desenharCelular(ctx, t, paleta)
    ctx.restore()
  }

  desenharCaminho(ctx, t, camera, paleta, formato)
  desenharInstituto(ctx, t, camera, paleta, formato)
  desenharRastro(ctx, t, camera, paleta, formato)
  desenharEnvelope(ctx, t, paleta, formato)
  desenharSucesso(ctx, t, paleta, formato)
}
