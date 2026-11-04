import { createContext, useContext } from 'react'

// Papéis iguais aos de perfis_privados.papel no banco.
// "visitante" é quem ainda não entrou. No banco, essa pessoa não tem linha.
export const PAPEIS = ['visitante', 'morador', 'comercio', 'moderador']

export const ContextoSessao = createContext(null)

// A sessão da pessoa. O papel de verdade vem de perfis_privados.papel (papelConta).
// Não recebe argumentos.
// Devolve o papel da navegação, o papel da conta, se está logada e o nome público.
export function useSessao() {
  const sessao = useContext(ContextoSessao)

  if (!sessao) {
    throw new Error('useSessao precisa ficar dentro de ProvedorSessao')
  }

  return sessao
}
