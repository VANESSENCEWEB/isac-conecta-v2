import { createContext, useContext } from 'react'

// Papéis iguais aos de perfis_privados.papel no banco.
// "visitante" é quem ainda não entrou. No banco, essa pessoa não tem linha.
export const PAPEIS = ['visitante', 'morador', 'comercio', 'moderador']

const CHAVE_TESTE = 'isac-perfil-teste'

export const ContextoSessao = createContext(null)

// Lê o perfil de teste guardado nesta aba.
// Não recebe argumentos.
// Devolve um dos papéis, ou "visitante" se não houver nada válido.
export function lerPapelTeste() {
  const salvo = window.sessionStorage.getItem(CHAVE_TESTE)

  if (PAPEIS.includes(salvo)) {
    return salvo
  }

  return 'visitante'
}

// Guarda o perfil de teste desta aba. Some quando a aba fecha.
// Recebe um dos papéis.
// Não devolve valor.
export function guardarPapelTeste(papel) {
  window.sessionStorage.setItem(CHAVE_TESTE, papel)
}

// A sessão da pessoa. Na etapa 5 o papel passa a vir de perfis_privados.papel.
// Não recebe argumentos.
// Devolve o papel, se está logada e a função para trocar o perfil de teste.
export function useSessao() {
  const sessao = useContext(ContextoSessao)

  if (!sessao) {
    throw new Error('useSessao precisa ficar dentro de ProvedorSessao')
  }

  return sessao
}
