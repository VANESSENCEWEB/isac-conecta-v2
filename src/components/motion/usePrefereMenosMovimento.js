import { useEffect, useState } from 'react'
import { EVENTO_ACESSIBILIDADE, menosAnimacaoLigada } from '../../utils/acessibilidade.js'

const CONSULTA = '(prefers-reduced-motion: reduce)'

// Lê, agora, se as animações devem ficar paradas.
// Não recebe argumentos.
// Devolve true ou false. Se o navegador não souber responder, devolve false.
function lerPreferencia() {
  if (typeof window === 'undefined') {
    return false
  }

  return menosAnimacaoLigada()
}

// Diz se a pessoa pediu para reduzir as animações:
//   • no aparelho ("reduzir movimento", no celular ou no computador), ou
//   • no menu do site (Acessibilidade → Menos animação).
// Acompanha a mudança: se ela ligar a opção com a tela aberta, o valor muda na hora.
// Não recebe argumentos.
// Devolve true quando as animações devem ficar paradas.
export default function usePrefereMenosMovimento() {
  const [prefere, setPrefere] = useState(lerPreferencia)

  useEffect(() => {
    const aoMudar = () => setPrefere(lerPreferencia())
    const consulta = window.matchMedia ? window.matchMedia(CONSULTA) : null

    consulta?.addEventListener('change', aoMudar)
    window.addEventListener(EVENTO_ACESSIBILIDADE, aoMudar)

    return () => {
      consulta?.removeEventListener('change', aoMudar)
      window.removeEventListener(EVENTO_ACESSIBILIDADE, aoMudar)
    }
  }, [])

  return prefere
}
