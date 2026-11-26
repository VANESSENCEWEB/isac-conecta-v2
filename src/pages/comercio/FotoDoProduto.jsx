import { buscarCategoria } from '../../dados/categorias.js'

// A foto de um produto. Sem foto, mostra o ícone 3D da categoria no lugar.
// Recebe o produto ({ foto, categoria }).
// Devolve a imagem (decorativa: o título do produto vem escrito ao lado).
export default function FotoDoProduto({ produto }) {
  if (produto?.foto) {
    return <img className="foto-produto" src={produto.foto} alt="" loading="lazy" />
  }

  const categoria = buscarCategoria(produto?.categoria || 'produtos')

  return (
    <span className={`foto-produto foto-produto--icone foto-produto--${categoria.id}`} aria-hidden="true">
      <img src={categoria.icone} alt="" />
    </span>
  )
}
