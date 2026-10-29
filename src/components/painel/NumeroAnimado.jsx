import { useEffect, useRef, useState } from 'react'
import { prefereMenosMovimento } from '../../utils/topoDoInicio.js'

// Número que "sobe" do zero até o valor (animação de contagem do painel).
// Quem pediu menos movimento no celular/computador vê o número direto, sem animar.
// Recebe o valor final, a duração em ms (padrão 900) e uma função para formatar
// (ex.: em reais). Devolve um <span> com o número.
export default function NumeroAnimado({ valor, duracao = 900, formatar = (n) => n.toLocaleString('pt-BR') }) {
  const alvo = Number(valor) || 0
  // Sem animação: mostra o número final na hora (não precisa contar).
  const semAnimar = alvo === 0 || prefereMenosMovimento()
  const [mostrado, setMostrado] = useState(0)
  const quadro = useRef(0)

  useEffect(() => {
    if (semAnimar) {
      return undefined
    }

    const inicio = performance.now()

    // A cada quadro da tela, calcula quanto do caminho já andou (0 a 1)
    // e usa uma curva que desacelera no fim (fica mais suave).
    function passo(agora) {
      const andou = Math.min(1, (agora - inicio) / duracao)
      const suave = 1 - (1 - andou) ** 3
      setMostrado(alvo * suave)
      if (andou < 1) {
        quadro.current = requestAnimationFrame(passo)
      }
    }

    quadro.current = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro.current)
  }, [alvo, duracao, semAnimar])

  // Inteiros aparecem inteiros durante a contagem; valores com centavos, com centavos.
  const atual = semAnimar ? alvo : mostrado
  const exibido = Number.isInteger(alvo) ? Math.round(atual) : Math.round(atual * 100) / 100

  return <span>{formatar(exibido)}</span>
}
