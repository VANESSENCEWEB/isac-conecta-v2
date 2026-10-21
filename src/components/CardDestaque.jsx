import { Link } from 'react-router-dom'
import { buscarCategoria } from '../dados/categorias.js'
import { formatarPreco } from '../utils/formatarPreco.js'
import { IconeCoracao, IconeEstrela, IconePino } from './Icones.jsx'
import './CardDestaque.css'

// Transforma "IMÓVEL" em "Imóvel", como no selo pequeno da foto.
// Recebe o selo em maiúsculas.
// Devolve o texto com só a primeira letra maiúscula.
function rotuloDaCategoria(selo) {
  if (!selo) {
    return ''
  }

  return selo.charAt(0) + selo.slice(1).toLowerCase()
}

// Card do carrossel "Em destaque": foto em cima e o texto embaixo.
// Recebe o anúncio, se está salvo e a função do coração.
// Devolve o card. O clique abre o detalhe; o coração não abre.
export default function CardDestaque({ anuncio, favorito = false, onFavoritar }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const foto = anuncio.fotos[0]

  return (
    <article className="card-destaque">
      <Link className="card-destaque__link" to={`/anuncio/${anuncio.id}`}>
        <span className="card-destaque__foto">
          {foto ? <img src={foto} alt="" /> : null}
          <span className="card-destaque__marcas">
            <span className="card-destaque__categoria">{rotuloDaCategoria(categoria.selo)}</span>
            <span className="card-destaque__selo">
              <IconeEstrela />
              Destaque
            </span>
          </span>
        </span>
        <span className="card-destaque__info">
          <span className="card-destaque__titulo">{anuncio.titulo}</span>
          <span className="card-destaque__preco">
            {preco.principal}
            {preco.sufixo ? <span>{preco.sufixo}</span> : null}
          </span>
          <span className="card-destaque__local">
            <IconePino />
            {anuncio.bairro}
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
