import { categorias } from '../../dados/categorias.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { etiquetaDoItem } from './roteiro.js'

// Acha a categoria pelo id que a IA devolveu ("produtos", "servicos"...).
// Recebe o id, ou null.
// Devolve a categoria da lista do app, ou null se a IA não soube.
function acharCategoria(id) {
  return categorias.find((categoria) => categoria.id === id) || null
}

// Monta o texto do preço com a mesma regra da Vitrine (RN03).
// Recebe o item da resposta da IA (tipo_preco com "_", como no banco).
// Devolve "R$ 250", "Grátis", "A combinar"... com " / diária" quando for diária.
function textoDoPreco(item) {
  const { principal, sufixo } = formatarPreco({ preco: item.preco, tipoPreco: item.tipo_preco })
  return `${principal}${sufixo}`
}

// Card de um anúncio que a IA montou.
// Recebe:
//   item       → um item da resposta da função classificar-anuncio
//   montando   → true mostra o "esqueleto" com brilho (o próximo card ainda vem)
// Devolve o card com ícone da categoria, título, preço e a etiqueta (golpe, repetido...).
export default function CardMontado({ item, montando = false }) {
  if (montando) {
    return (
      <div className="card-montado card-montado--montando" aria-hidden="true">
        <span className="card-montado__icone" />
        <span className="card-montado__linhas">
          <span className="card-montado__linha" />
          <span className="card-montado__linha card-montado__linha--curta" />
        </span>
      </div>
    )
  }

  const categoria = acharCategoria(item.categoria)
  const etiqueta = etiquetaDoItem(item)

  return (
    <article className={`card-montado card-montado--${etiqueta.tipo}`}>
      <span className="card-montado__icone">
        {categoria ? <img src={categoria.icone} alt="" width="30" height="30" /> : null}
      </span>
      <span className="card-montado__linhas">
        <h3 className="card-montado__titulo">{item.titulo}</h3>
        <span className="card-montado__preco">{textoDoPreco(item)}</span>
      </span>
      <span className={`card-montado__etiqueta card-montado__etiqueta--${etiqueta.tipo}`}>{etiqueta.texto}</span>
    </article>
  )
}
