import { useMemo, useState } from 'react'
import { ContextoSessao, guardarPapelTeste, lerPapelTeste } from '../hooks/useSessao.js'

// Guarda o perfil de teste e entrega para as telas pelo useSessao().
// Recebe o resto do aplicativo (children).
// Devolve o aplicativo com a sessão disponível.
export function ProvedorSessao({ children }) {
  const [papel, setPapel] = useState(lerPapelTeste)

  const sessao = useMemo(() => {
    // Troca o perfil falso usado para testar as rotas.
    // Recebe um dos papéis: visitante, morador, comercio ou moderador.
    // Não devolve valor.
    function trocarPapel(proximo) {
      guardarPapelTeste(proximo)
      setPapel(proximo)
    }

    return {
      papel,
      logado: papel !== 'visitante',
      trocarPapel,
    }
  }, [papel])

  return <ContextoSessao.Provider value={sessao}>{children}</ContextoSessao.Provider>
}
