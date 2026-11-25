import { categorias } from '../../dados/categorias.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { etiquetaDoItem } from './roteiro.js'
import { precisaDeFoto } from '../../utils/rascunhoAnuncio.js'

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
        <div className="card-montado__topo">
          <span className="card-montado__icone" />
          <span className="card-montado__linhas">
            <span className="card-montado__linha" />
            <span className="card-montado__linha card-montado__linha--curta" />
          </span>
        </div>
      </div>
    )
  }

  const categoria = acharCategoria(item.categoria)
  const etiqueta = etiquetaDoItem(item)
  // Produtos e imóveis só vão para a moderação com foto: avisamos já aqui
  const exigeFoto = precisaDeFoto(item.categoria)

  return (
    <article className={`card-montado card-montado--${etiqueta.tipo}`}>
      <div className="card-montado__topo">
        <span className="card-montado__icone">
          {categoria ? <img src={categoria.icone} alt="" width="30" height="30" /> : null}
        </span>
        <span className="card-montado__linhas">
          <h3 className="card-montado__titulo">{item.titulo}</h3>
          {/* Categoria + preço na mesma linha: a pessoa vê o que a IA entendeu */}
          <span className="card-montado__preco">
            {categoria ? <span className="card-montado__categoria">{categoria.nome}</span> : null}
            {textoDoPreco(item)}
          </span>
        </span>
      </div>
      {/* Etiquetas numa linha própria: cabem em qualquer largura de card */}
      <div className="card-montado__chips">
        <span className={`card-montado__etiqueta card-montado__etiqueta--${etiqueta.tipo}`}>{etiqueta.texto}</span>
        {exigeFoto ? (
          <span className="card-montado__exige">
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
              <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M4 8h3l2-2.5h6L17 8h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />
            </svg>
            Foto obrigatória
          </span>
        ) : null}
      </div>
    </article>
  )
}
