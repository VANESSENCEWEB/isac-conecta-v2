import { Link } from 'react-router-dom'
import { buscarCategoria } from '../dados/categorias.js'
import { formatarPreco } from '../utils/formatarPreco.js'
import { IconeCoracao, IconeEstrela } from './Icones.jsx'
import './CardDestaque.css'

// Transforma "SERVIÇO" em "Serviço", para a linha pequena do destaque.
// Recebe o selo em maiúsculas.
// Devolve o texto com só a primeira letra maiúscula.
function rotuloDaCategoria(selo) {
  if (!selo) {
    return ''
  }

  return selo.charAt(0) + selo.slice(1).toLowerCase()
}

// Card grande do carrossel "Em destaque".
// Recebe o anúncio, se está salvo e a função do coração.
// Devolve o card com foto, selo e preço.
export default function CardDestaque({ anuncio, favorito = false, onFavoritar }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)

  return (
    <article className="card-destaque">
      <Link className="card-destaque__link" to={`/anuncio/${anuncio.id}`}>
        <img src={anuncio.fotos[0]} alt="" />
        <span className="card-destaque__sombra" aria-hidden="true" />
        <span className="card-destaque__selo">
          <IconeEstrela />
          Destaque
        </span>
        <span className="card-destaque__texto">
          <span className="card-destaque__origem">
            {rotuloDaCategoria(categoria.selo)} · {anuncio.bairro}
          </span>
          <span className="card-destaque__titulo">{anuncio.titulo}</span>
          <span className="card-destaque__preco">
            {preco.principal}
            {preco.sufixo ? <span>{preco.sufixo}</span> : null}
          </span>
        </span>
      </Link>
      <button
        className="card-destaque__favorito"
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
