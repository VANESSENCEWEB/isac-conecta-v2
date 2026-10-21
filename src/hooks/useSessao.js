import { createContext, useContext } from 'react'

// Papéis iguais aos de perfis_privados.papel no banco.
// "visitante" é quem ainda não entrou. No banco, essa pessoa não tem linha.
export const PAPEIS = ['visitante', 'morador', 'comercio', 'moderador']

const CHAVE_TESTE = 'isac-perfil-teste'

export const ContextoSessao = createContext(null)

// Lê o perfil simulado desta aba. Só existe no modo de desenvolvimento.
// Não recebe argumentos.
// Devolve um papel, ou null quando ninguém escolheu a simulação.
export function lerPapelTeste() {
  if (!import.meta.env.DEV) {
    return null
  }

  const salvo = window.sessionStorage.getItem(CHAVE_TESTE)

  if (PAPEIS.includes(salvo)) {
    return salvo
  }

  return null
}

// Guarda ou apaga o perfil simulado desta aba.
// Recebe um papel, ou null para esquecer a simulação.
// Não devolve valor.
export function guardarPapelTeste(papel) {
  if (!import.meta.env.DEV) {
    return
  }

  if (!papel) {
    window.sessionStorage.removeItem(CHAVE_TESTE)
    return
  }

  window.sessionStorage.setItem(CHAVE_TESTE, papel)
}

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
