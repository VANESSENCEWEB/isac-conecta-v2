import { useSyncExternalStore } from 'react'

// A partir desta largura o site usa o layout de computador (igual aos @media dos CSS).
const CONSULTA_TELA_LARGA = '(min-width: 900px)'

// Lê agora se a tela está larga. Sem matchMedia (teste, robô), considera celular.
// Não recebe nada. Devolve true ou false.
function telaLargaAgora() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(CONSULTA_TELA_LARGA).matches)
}

// Avisa o React quando a largura cruza os 900 px (girar o celular, redimensionar a janela).
// Recebe a função de aviso do React. Devolve a função que para de escutar.
function escutarLargura(avisar) {
  const consulta = window.matchMedia?.(CONSULTA_TELA_LARGA)
  consulta?.addEventListener('change', avisar)
  return () => consulta?.removeEventListener('change', avisar)
}

// Hook: diz se a tela tem 900 px ou mais.
// Serve para montar só a versão certa de uma parte (e não as duas escondidas com CSS),
// o que evita títulos repetidos e animações rodando sem ninguém ver.
// Não recebe nada. Devolve true (computador) ou false (celular).
export function useTelaLarga() {
  return useSyncExternalStore(escutarLargura, telaLargaAgora, () => false)
}
