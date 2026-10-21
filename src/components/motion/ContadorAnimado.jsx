import { useEffect, useRef, useState } from 'react'
import usePrefereMenosMovimento from './usePrefereMenosMovimento.js'

const DURACAO_MS = 450

// Curva "sai rápido e chega devagar": o número desacelera no fim.
// Recebe o progresso de 0 a 1.
// Devolve o progresso suavizado, também de 0 a 1.
function suavizar(progresso) {
  return 1 - (1 - progresso) ** 3
}

// Número que "conta" até o valor novo em vez de pular (ex.: 19 → 24).
// Recebe o valor final. null = ainda não sabemos (mostra "—", sem inventar zero).
// Devolve o número formatado em português (1.240), com largura fixa por dígito
// (font-variant-numeric: tabular-nums, no CSS) para o texto não tremer.
export default function ContadorAnimado({ valor }) {
  const parado = usePrefereMenosMovimento()
  const [mostrado, setMostrado] = useState(valor ?? 0)
  const refMostrado = useRef(valor ?? 0)

  useEffect(() => {
    const inicio = refMostrado.current
    const fim = valor ?? 0

    // Sem animação: vai direto para o número final
    if (parado || inicio === fim) {
      refMostrado.current = fim
      setMostrado(fim)
      return undefined
    }

    const comecou = performance.now()
    let quadro = 0

    // Desenha um passo da contagem a cada quadro da tela (cerca de 60 por segundo)
    function passo(agora) {
      const progresso = Math.min(1, (agora - comecou) / DURACAO_MS)
      const atual = Math.round(inicio + (fim - inicio) * suavizar(progresso))
      refMostrado.current = atual
      setMostrado(atual)
      if (progresso < 1) {
        quadro = requestAnimationFrame(passo)
      }
    }

    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [valor, parado])

  if (valor === null || valor === undefined) {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="processando__so-leitor">calculando</span>
      </>
    )
  }

  return <>{mostrado.toLocaleString('pt-BR')}</>
}
