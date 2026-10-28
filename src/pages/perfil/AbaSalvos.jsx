import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CardAnuncio from '../../components/CardAnuncio.jsx'
import { useFavoritos } from '../../contexto/favoritos.js'
import { buscarAnunciosPorIds } from '../../services/anuncios.js'

// Aba Salvos: os anúncios que a pessoa marcou com o coração (e que ainda estão no ar).
// Não recebe propriedades.
// Devolve a lista de cards.
export default function AbaSalvos() {
  const { idsFavoritos = [], estaFavorito, alternarFavorito } = useFavoritos()
  const [carga, setCarga] = useState({ chave: null, anuncios: [], erro: '' })
  const chave = idsFavoritos.join(',')

  useEffect(() => {
    let viva = true

    buscarAnunciosPorIds(chave ? chave.split(',') : []).then((resultado) => {
      if (viva) {
        setCarga({ chave, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [chave])

  const carregando = carga.chave !== chave

  return (
    <section className="perfil-bloco" aria-labelledby="titulo-salvos">
      <h2 id="titulo-salvos">Salvos</h2>
      {carregando ? <p aria-busy="true">Carregando…</p> : null}
      {carga.erro ? <p className="perfil-bloco__vazio">{carga.erro}</p> : null}
      {!carregando && carga.anuncios.length === 0 ? (
        <p className="perfil-bloco__vazio">
          Nada salvo ainda. Toque no coração de um anúncio para guardar aqui. <Link to="/vitrine">Ir para a vitrine</Link>
        </p>
      ) : null}
      <div className="perfil-cards">
        {carga.anuncios.map((anuncio) => (
          <CardAnuncio key={anuncio.id} anuncio={anuncio} favorito={estaFavorito(anuncio.id)} onFavoritar={alternarFavorito} />
        ))}
      </div>
    </section>
  )
}
