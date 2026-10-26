import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSessao } from '../hooks/useSessao.js'
import { listarFavoritos, removerFavorito, salvarFavorito } from '../services/favoritos.js'
import { ContextoFavoritos } from './favoritos.js'

// Guarda quais anúncios a pessoa marcou com o coração.
// Com conta de verdade, a lista vem do banco e cada clique grava lá.
// No perfil de teste (seletor do modo de desenvolvimento), o coração só muda na tela.
// Recebe os componentes filhos.
// Devolve esses filhos com a lista de favoritos disponível.
export function ProvedorFavoritos({ children }) {
  const { contaReal } = useSessao()
  const [idsDaConta, setIdsDaConta] = useState([]) // vêm do banco
  const [idsDeTeste, setIdsDeTeste] = useState([]) // perfil de teste: só na tela
  const [erro, setErro] = useState('')
  const ids = contaReal ? idsDaConta : idsDeTeste
  const setIds = contaReal ? setIdsDaConta : setIdsDeTeste

  // Quando a pessoa entra, carrega os salvos dela.
  // Quando ela sai, a limpeza (o "return") apaga a lista, para a próxima conta
  // que entrar neste celular não ver os salvos de outra pessoa.
  // "viva" evita gravar o resultado se a pessoa saiu antes da resposta chegar.
  useEffect(() => {
    if (!contaReal) {
      return undefined
    }

    let viva = true

    listarFavoritos().then((resultado) => {
      if (viva) {
        setIdsDaConta(resultado.ids)
        setErro(resultado.erro)
      }
    })

    return () => {
      viva = false
      setIdsDaConta([])
    }
  }, [contaReal])

  // Liga ou desliga um anúncio na lista.
  // Muda a tela na hora e grava no banco. Se o banco recusar, desfaz e avisa.
  // Recebe o id.
  // Não devolve valor.
  const alternarFavorito = useCallback(async (id) => {
    const estavaSalvo = ids.includes(id)
    const comOAnuncio = (lista) => (lista.includes(id) ? lista : [...lista, id])
    const semOAnuncio = (lista) => lista.filter((item) => item !== id)

    setErro('')
    setIds((atual) => (estavaSalvo ? semOAnuncio(atual) : comOAnuncio(atual)))

    if (!contaReal) {
      return
    }

    const resultado = estavaSalvo ? await removerFavorito(id) : await salvarFavorito(id)

    if (resultado.erro) {
      setIds((atual) => (estavaSalvo ? comOAnuncio(atual) : semOAnuncio(atual)))
      setErro(resultado.erro)
    }
  }, [contaReal, ids, setIds])

  // Diz se aquele anúncio está marcado.
  // Recebe o id.
  // Devolve true ou false.
  const estaFavorito = useCallback((id) => ids.includes(id), [ids])

  const valor = useMemo(
    () => ({ alternarFavorito, estaFavorito, erroFavoritos: erro, idsFavoritos: ids }),
    [alternarFavorito, estaFavorito, erro, ids],
  )

  return <ContextoFavoritos.Provider value={valor}>{children}</ContextoFavoritos.Provider>
}
