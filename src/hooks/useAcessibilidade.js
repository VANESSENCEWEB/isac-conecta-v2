import { useCallback, useEffect, useState } from 'react'
import {
  EVENTO_ACESSIBILIDADE,
  aplicarPreferencias,
  lerPreferencias,
  salvarPreferencias,
} from '../utils/acessibilidade.js'

// As preferências de acessibilidade (Texto maior, Alto contraste, Menos animação).
// Não recebe argumentos.
// Devolve { preferencias, alternar }:
//   • preferencias: { textoMaior, altoContraste, menosAnimacao }, cada uma true ou false;
//   • alternar(opcao): liga ou desliga uma opção, salva no aparelho e aplica na hora.
export default function useAcessibilidade() {
  const [preferencias, setPreferencias] = useState(lerPreferencias)

  // Se outra parte do site mudar uma opção, este hook acompanha.
  useEffect(() => {
    const aoMudar = (evento) => setPreferencias(evento.detail)
    window.addEventListener(EVENTO_ACESSIBILIDADE, aoMudar)
    return () => window.removeEventListener(EVENTO_ACESSIBILIDADE, aoMudar)
  }, [])

  // Liga ou desliga uma opção.
  // Recebe o nome da opção ("textoMaior", "altoContraste" ou "menosAnimacao").
  // Não devolve valor.
  const alternar = useCallback((opcao) => {
    const novas = { ...lerPreferencias(), [opcao]: !lerPreferencias()[opcao] }
    salvarPreferencias(novas)
    aplicarPreferencias(novas)
  }, [])

  return { preferencias, alternar }
}
