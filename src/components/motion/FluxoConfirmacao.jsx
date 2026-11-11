import { useCallback, useEffect, useRef, useState } from 'react'
import { desenharQuadro } from './fluxoConfirmacao/desenharQuadro.js'
import { useTelaLarga } from '../../hooks/useTelaLarga.js'
import { ALTURA, CICLO, DURACAO, FORMATO_LARGO, FORMATO_RETRATO, tempoDoCiclo } from './fluxoConfirmacao/linhaDoTempo.js'
import { lerPaleta } from './fluxoConfirmacao/paleta.js'
import usePrefereMenosMovimento from './usePrefereMenosMovimento.js'
import './FluxoConfirmacao.css'

// =============================================================================
// MOTION "CONFIRMAR O WHATSAPP" (aviso do /publicar)
// Mostra em ~11 s como funciona: a pessoa manda o código pelo WhatsApp, a mensagem
// vira um envelope, viaja pelo bairro e chega no cartão do Instituto ISAC, que confere
// o código ("Código conferido · Verificado pelo ISAC"). Aí aparece "WhatsApp confirmado ·
// Pronto para anunciar". Depois recomeça.
//
// Dois formatos (o componente escolhe sozinho pela largura da tela):
//   • celular: palco quase quadrado (900 × 1000);
//   • computador (900 px ou mais): banner largo (2200 × 1000), para ficar no alto da página.
//
// Como funciona por dentro (resumo):
//   • O desenho é um <canvas>. Cada quadro é uma função do tempo (desenharQuadro.js).
//   • Este componente só cuida do RELÓGIO: avança o tempo, pausa, recomeça e
//     ajusta o tamanho do canvas e o formato (celular ou computador).
//   • As cores vêm dos tokens do design system (paleta.js).
//
// Acessibilidade:
//   • O desenho é só ilustração (aria-hidden); um resumo em texto vale para o leitor de tela.
//   • Botão de pausar (WCAG 2.2.2: movimento com mais de 5 s precisa poder parar).
//   • "Reduzir movimento" (do aparelho ou do menu do site): mostra só a cena final, parada.
//   • Só anima enquanto estiver visível na tela (economiza bateria).
// =============================================================================

// A cada quantos quadros relemos as cores (para acompanhar o "Alto contraste").
const QUADROS_ENTRE_LEITURAS_DA_PALETA = 45

// Fontes que o desenho usa. Se ainda não carregaram, o desenho é refeito quando chegarem.
const FONTES = ['800 40px "Bricolage Grotesque"', '500 20px "DM Sans"', '700 20px "DM Sans"']

// Pinta um quadro no canvas, já no tamanho certo da tela.
// Recebe o canvas, a referência da paleta (para reaproveitar as cores já lidas),
// o segundo da história, o formato (retrato ou largo) e se deve reler as cores agora.
// Não devolve valor.
function pintar(canvas, paletaRef, segundo, formato, reler) {
  const ctx = canvas.getContext('2d')

  if (!ctx || canvas.clientWidth === 0) {
    return
  }

  // Telas "retina" têm mais pontos por pixel: usamos até 2x para ficar nítido sem pesar.
  const densidade = Math.min(window.devicePixelRatio || 1, 2)
  const largura = Math.round(canvas.clientWidth * densidade)
  const altura = Math.round((canvas.clientWidth * ALTURA * densidade) / formato.largura)

  if (canvas.width !== largura || canvas.height !== altura) {
    canvas.width = largura
    canvas.height = altura
  }

  if (!paletaRef.current || reler) {
    paletaRef.current = lerPaleta(canvas)
  }

  // Escala o desenho (medida lógica do formato) para o tamanho real do canvas.
  ctx.setTransform(largura / formato.largura, 0, 0, largura / formato.largura, 0, 0)
  desenharQuadro(ctx, segundo, paletaRef.current, formato)
}

// Hook: diz se o elemento está aparecendo na tela.
// Recebe a referência do elemento. Devolve true ou false.
// Sem IntersectionObserver (navegador antigo, teste), considera sempre visível.
function useVisivel(elementoRef) {
  const [visivel, setVisivel] = useState(true)

  useEffect(() => {
    const elemento = elementoRef.current

    if (!elemento || typeof IntersectionObserver === 'undefined') {
      return undefined
    }

    const observador = new IntersectionObserver(([entrada]) => setVisivel(entrada.isIntersecting), { threshold: 0.05 })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [elementoRef])

  return visivel
}

// O motion inteiro. Não recebe propriedades.
// Devolve a figura com o canvas animado e o botão de pausar.
export default function FluxoConfirmacao() {
  const parado = usePrefereMenosMovimento()
  const formato = useTelaLarga() ? FORMATO_LARGO : FORMATO_RETRATO
  const [pausado, setPausado] = useState(false)
  const figuraRef = useRef(null)
  const canvasRef = useRef(null)
  const paletaRef = useRef(null)
  // Segundos corridos do relógio. Fica guardado aqui para a pausa continuar de onde parou.
  const relogioRef = useRef(0)
  const visivel = useVisivel(figuraRef)

  // Repinta o quadro atual (usado ao redimensionar, pausar e quando as fontes chegam).
  const repintar = useCallback(() => {
    const canvas = canvasRef.current
    if (canvas) {
      const segundo = parado ? DURACAO - 0.0001 : tempoDoCiclo(relogioRef.current)
      pintar(canvas, paletaRef, segundo, formato, true)
    }
  }, [parado, formato])

  // O relógio: a cada quadro do navegador, avança o tempo e pinta.
  // Só roda quando está visível, sem pausa e sem pedido de "menos movimento".
  useEffect(() => {
    if (parado || pausado || !visivel) {
      return undefined
    }

    let ultimo = performance.now()
    let quadros = 0
    let pedido = 0

    function aCadaQuadro(agora) {
      // Se a aba ficou escondida por muito tempo, não "pula" a história: limita o salto.
      relogioRef.current = (relogioRef.current + Math.min((agora - ultimo) / 1000, 0.1)) % CICLO
      ultimo = agora
      quadros += 1

      if (canvasRef.current) {
        pintar(canvasRef.current, paletaRef, tempoDoCiclo(relogioRef.current), formato, quadros % QUADROS_ENTRE_LEITURAS_DA_PALETA === 0)
      }

      pedido = window.requestAnimationFrame(aCadaQuadro)
    }

    pedido = window.requestAnimationFrame(aCadaQuadro)
    return () => window.cancelAnimationFrame(pedido)
  }, [parado, pausado, visivel, formato])

  // Quando o tamanho da tela muda (girar o celular, redimensionar a janela), repinta.
  useEffect(() => {
    const figura = figuraRef.current
    if (!figura || typeof ResizeObserver === 'undefined') {
      return undefined
    }

    const observador = new ResizeObserver(repintar)
    observador.observe(figura)
    return () => observador.disconnect()
  }, [repintar])

  // Quando o usuário liga "menos movimento" ou pausa, mostra o quadro parado certo.
  useEffect(() => {
    repintar()
  }, [repintar, pausado, parado])

  // Garante as fontes do site e repinta quando elas chegam (senão o 1º quadro usa fonte reserva).
  useEffect(() => {
    if (!document.fonts?.load) {
      return undefined
    }

    let viva = true
    Promise.all(FONTES.map((fonte) => document.fonts.load(fonte))).then(() => {
      if (viva) {
        repintar()
      }
    })

    return () => {
      viva = false
    }
  }, [repintar])

  return (
    <figure className={`fluxo-conf fluxo-conf--${formato.nome}`} ref={figuraRef}>
      <figcaption className="fluxo-conf__resumo">
        Você manda o código pelo WhatsApp para o ISAC. A mensagem viaja até o Instituto ISAC, que confere o código e verifica. Pronto:
        o seu número fica confirmado e você já pode anunciar.
      </figcaption>

      <canvas ref={canvasRef} className="fluxo-conf__canvas" aria-hidden="true" />

      {parado ? null : (
        <button
          type="button"
          className="fluxo-conf__pausar"
          aria-pressed={pausado}
          aria-label={pausado ? 'Continuar animação' : 'Pausar animação'}
          onClick={() => setPausado((atual) => !atual)}
        >
          {pausado ? (
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7 5.5v9l7.5-4.5L7 5.5Z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7.5 5.5v9M12.5 5.5v9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          )}
        </button>
      )}
    </figure>
  )
}
