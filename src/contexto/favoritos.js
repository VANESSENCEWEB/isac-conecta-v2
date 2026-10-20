import { createContext, useContext } from 'react'

export const ContextoFavoritos = createContext(null)

// Lê a lista de favoritos de dentro de um componente.
// Não recebe argumentos.
// Devolve as funções alternarFavorito e estaFavorito.
export function useFavoritos() {
  return useContext(ContextoFavoritos)
}
