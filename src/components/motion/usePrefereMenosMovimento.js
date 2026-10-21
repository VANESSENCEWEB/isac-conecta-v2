import { useEffect, useState } from 'react'

const CONSULTA = '(prefers-reduced-motion: reduce)'

// Lê, uma vez, se o aparelho pede "reduzir movimento".
// Não recebe argumentos.
// Devolve true ou false. Se o navegador não souber responder, devolve false.
function lerPreferencia() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false
  }

  return window.matchMedia(CONSULTA).matches
}

// Diz se a pessoa pediu para reduzir as animações (no celular ou no computador).
// Acompanha a mudança: se ela ligar a opção com a tela aberta, o valor muda na hora.
// Não recebe argumentos.
// Devolve true quando as animações devem ficar paradas.
export default function usePrefereMenosMovimento() {
  const [prefere, setPrefere] = useState(lerPreferencia)

  useEffect(() => {
    if (!window.matchMedia) {
      return undefined
    }

    const consulta = window.matchMedia(CONSULTA)
    const aoMudar = () => setPrefere(consulta.matches)

    consulta.addEventListener('change', aoMudar)
    return () => consulta.removeEventListener('change', aoMudar)
  }, [])

  return prefere
}
