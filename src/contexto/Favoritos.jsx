import { useState } from 'react'
import { ContextoFavoritos } from './favoritos.js'

// Guarda na memória quais anúncios a pessoa marcou com o coração.
// Nesta etapa o coração só muda na tela. A conta de verdade entra depois.
// Recebe os componentes filhos.
// Devolve esses filhos com a lista de favoritos disponível.
export function ProvedorFavoritos({ children }) {
  const [ids, setIds] = useState([])

  // Liga ou desliga um anúncio na lista.
  // Recebe o id.
  // Não devolve valor: atualiza o estado.
  function alternarFavorito(id) {
    setIds((atual) => {
      if (atual.includes(id)) {
        return atual.filter((item) => item !== id)
      }

      return [...atual, id]
    })
  }

  // Diz se aquele anúncio está marcado.
  // Recebe o id.
  // Devolve true ou false.
  function estaFavorito(id) {
    return ids.includes(id)
  }

  return (
    <ContextoFavoritos.Provider value={{ alternarFavorito, estaFavorito }}>
      {children}
    </ContextoFavoritos.Provider>
  )
}
