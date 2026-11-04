import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { LINK_DOS_SALVOS } from '../components/itensNavegacao.js'
import { useFavoritos } from '../contexto/favoritos.js'
import { useSessao } from './useSessao.js'

// O que acontece ao tocar no coração de um anúncio.
//   • quem já entrou: salva (ou tira dos salvos);
//   • visitante: vai para o convite "Entre para ver seus salvos".
//     Antes o coração do visitante mudava só na tela e se perdia, o que confundia.
// Não recebe argumentos.
// Devolve a função aoTocarNoCoracao(id).
export default function useSalvarOuConvidar() {
  const navigate = useNavigate()
  const { logado } = useSessao()
  const { alternarFavorito } = useFavoritos()

  return useCallback(
    (id) => {
      if (!logado) {
        navigate(LINK_DOS_SALVOS)
        return
      }

      alternarFavorito(id)
    },
    [logado, navigate, alternarFavorito],
  )
}
