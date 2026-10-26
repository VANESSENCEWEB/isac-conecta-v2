import { createContext, useContext } from 'react'

export const ContextoFavoritos = createContext(null)

// Lê a lista de favoritos de dentro de um componente.
// Não recebe argumentos.
// Devolve alternarFavorito, estaFavorito, erroFavoritos (a frase do último erro, ou vazio)
// e idsFavoritos (a lista de ids salvos, usada no Perfil).
export function useFavoritos() {
  return useContext(ContextoFavoritos)
}
