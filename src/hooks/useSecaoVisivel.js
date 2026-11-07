import { useEffect, useState } from 'react'

// Hook: descobre qual seção da página está sendo lida agora.
// Serve para acender o item certo no índice "Nesta página".
// Recebe a lista de ids das seções (na ordem da página).
// Devolve o id da seção visível (começa pela primeira).
//
// Como funciona: o IntersectionObserver avisa quando uma seção passa
// pela faixa de cima da tela (logo abaixo do cabeçalho preso).
// Sem IntersectionObserver (navegador antigo, teste), fica na primeira seção.
export function useSecaoVisivel(ids) {
  const [ativa, setAtiva] = useState(ids[0] ?? null)
  // Uma chave de texto, para o efeito só rodar de novo quando a lista mudar de verdade.
  const chave = ids.join('|')

  // Volta para a primeira seção quando troca de documento (outra aba).
  useEffect(() => {
    setAtiva(ids[0] ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return undefined
    }

    const elementos = ids.map((id) => document.getElementById(id)).filter(Boolean)

    // Quando uma seção entra na faixa de leitura, ela vira a ativa.
    const observador = new IntersectionObserver(
      (entradas) => {
        const visiveis = entradas.filter((entrada) => entrada.isIntersecting)
        if (visiveis.length > 0) {
          setAtiva(visiveis[0].target.id)
        }
      },
      // Faixa de leitura: de 140 px abaixo do topo (cabeçalho) até 60% da tela.
      { rootMargin: '-140px 0px -60% 0px' },
    )

    elementos.forEach((elemento) => observador.observe(elemento))
    return () => observador.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  return ativa
}
