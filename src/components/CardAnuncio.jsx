import { Link } from 'react-router-dom'
import { buscarCategoria } from '../dados/categorias.js'
import { formatarDistancia } from '../utils/formatarDistancia.js'
import { formatarPreco } from '../utils/formatarPreco.js'
import { formatarQuando } from '../utils/formatarQuando.js'
import { IconeCamadas, IconeCoracao, IconePino, IconeVerificado } from './Icones.jsx'
import './CardAnuncio.css'

// Monta a linha "bairro · distância · tempo".
// A distância só aparece quando existe (vem com o "Perto de mim").
// Recebe o anúncio.
// Devolve o texto.
function textoDoLocal(anuncio) {
  const partes = [anuncio.bairro]

  if (typeof anuncio.distanciaKm === 'number') {
    partes.push(formatarDistancia(anuncio.distanciaKm))
  }

  partes.push(formatarQuando(anuncio.horasAtras))
  return partes.join(' · ')
}

// Card horizontal da lista "Perto de você".
// Recebe o anúncio, se o coração está marcado e a função do coração.
// Devolve o card. O clique no card abre o detalhe; o coração não abre.
export default function CardAnuncio({ anuncio, favorito = false, onFavoritar }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const foto = anuncio.fotos[0]

  return (
    <article className="card-anuncio">
      <Link className="card-anuncio__link" to={`/anuncio/${anuncio.id}`}>
        {foto ? (
          <img className="card-anuncio__foto" src={foto} alt="" />
        ) : (
          <span className={`card-anuncio__foto card-anuncio__foto--${categoria.circulo}`} aria-hidden="true">
            <img src={categoria.icone} alt="" width="48" height="48" />
          </span>
        )}
        <span className="card-anuncio__info">
          <span className="card-anuncio__topo">
            <span className={`card-anuncio__selo card-anuncio__selo--${categoria.circulo}`}>{categoria.selo}</span>
            {anuncio.verificado ? (
              <span className="card-anuncio__verificado">
                <IconeVerificado />
                Verificado
              </span>
            ) : null}
          </span>
          <span className="card-anuncio__titulo">{anuncio.titulo}</span>
          <span className="card-anuncio__preco">
            {preco.principal}
            {preco.sufixo ? <span className="card-anuncio__sufixo">{preco.sufixo}</span> : null}
          </span>
          <span className="card-anuncio__local">
            <IconePino />
            <span>{textoDoLocal(anuncio)}</span>
          </span>
          {anuncio.qtdAgrupados > 1 ? (
            <span className="card-anuncio__grupo">
              <IconeCamadas />
              {anuncio.qtdAgrupados} anúncios iguais agrupados
            </span>
          ) : null}
        </span>
      </Link>
      <button
        className={favorito ? 'card-anuncio__favorito card-anuncio__favorito--marcado' : 'card-anuncio__favorito'}
        type="button"
        aria-pressed={favorito}
        aria-label={favorito ? 'Remover dos salvos' : 'Salvar anúncio'}
        onClick={() => onFavoritar(anuncio.id)}
      >
        <IconeCoracao preenchido={favorito} />
      </button>
    </article>
  )
}
