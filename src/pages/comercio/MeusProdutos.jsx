import { Link } from 'react-router-dom'
import { IconeEstrela } from '../../components/Icones.jsx'
import { destaqueEstaValendo } from '../../utils/converterAnuncio.js'
import { dataCurta } from '../../utils/comercio.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import FotoDoProduto from './FotoDoProduto.jsx'

// Um produto à venda: foto grande, preço e o botão para destacar.
// Recebe o produto, se já está em análise e a posição (para entrar um depois do outro).
// Devolve o item da lista.
function CartaoProduto({ produto, emAnalise, posicao }) {
  const emDestaque = destaqueEstaValendo(produto.destaqueAte)
  const preco = formatarPreco(produto)

  return (
    <li className={emDestaque ? 'produto produto--destaque' : 'produto'} style={{ '--ordem': posicao }}>
      <div className="produto__imagem">
        <FotoDoProduto produto={produto} />
        {emDestaque ? (
          <span className="produto__fita"><IconeEstrela /> Em destaque</span>
        ) : null}
      </div>
      <div className="produto__corpo">
        <h3>{produto.titulo}</h3>
        <p className="produto__preco">{preco.principal}{preco.sufixo}</p>
        {emDestaque ? <p className="produto__nota">No topo até {dataCurta(produto.destaqueAte)}</p> : null}
        {emAnalise && !emDestaque ? <p className="produto__nota">Destaque em análise</p> : null}
        {!emDestaque && !emAnalise ? (
          <Link className="botao botao--destaque" to={`/negocio/destaque?anuncio=${produto.id}`}>Destacar</Link>
        ) : null}
      </div>
    </li>
  )
}

// "O que você está vendendo": os anúncios no ar, em grade.
// Recebe os produtos, os ids em análise e se a busca já terminou.
// Devolve a seção.
export default function MeusProdutos({ produtos, idsEmAnalise, pronta }) {
  return (
    <section className="negocio__secao" aria-labelledby="titulo-produtos" aria-busy={!pronta}>
      <div className="negocio__titulo-secao">
        <h2 id="titulo-produtos">O que você está vendendo</h2>
        <Link to="/meus-anuncios">Ver todos os anúncios</Link>
      </div>

      {pronta && produtos.length === 0 ? (
        <div className="negocio__vazio">
          <p>Você ainda não tem anúncio no ar. Publique um para poder destacar.</p>
          <Link className="botao botao--primario" to="/publicar">Anunciar</Link>
        </div>
      ) : null}

      <ul className="negocio__produtos">
        {produtos.map((produto, posicao) => (
          <CartaoProduto key={produto.id} produto={produto} posicao={posicao} emAnalise={idsEmAnalise.has(produto.id)} />
        ))}
      </ul>
    </section>
  )
}
