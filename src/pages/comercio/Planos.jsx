import { Link } from 'react-router-dom'
import { AVISO_SEM_GARANTIA, emReais, PLANOS_DE_DESTAQUE } from '../../utils/comercio.js'

// O que cada plano inclui (RF24).
const INCLUI_GRATIS = ['Publicar com a ajuda da IA', 'Aparecer na vitrine do bairro', 'Contato direto pelo WhatsApp']
const INCLUI_DESTAQUE = ['Tudo do Grátis', 'Lugar no carrossel "Em destaque", no topo da vitrine', 'Selo "Destaque" no anúncio']

// Os planos lado a lado: Grátis × Destaque. O Destaque tem a borda animada.
// Não recebe propriedades.
// Devolve a seção.
export default function Planos() {
  return (
    <section className="negocio__secao" aria-labelledby="titulo-planos">
      <div className="negocio__titulo-secao">
        <h2 id="titulo-planos">Planos</h2>
      </div>
      <div className="negocio__planos">
        <article className="plano">
          <h3>Grátis</h3>
          <p className="plano__preco">R$ 0</p>
          <ul>{INCLUI_GRATIS.map((item) => <li key={item}>{item}</li>)}</ul>
          <p className="plano__nota">É o que você já usa.</p>
        </article>

        <article className="plano plano--destaque">
          <h3>Destaque</h3>
          <ul>{INCLUI_DESTAQUE.map((item) => <li key={item}>{item}</li>)}</ul>
          {/* Cada preço já abre a contratação com o plano marcado. */}
          <div className="plano__precos">
            {PLANOS_DE_DESTAQUE.map((plano) => (
              <Link key={plano.id} className="plano__escolha" to={`/negocio/destaque?plano=${plano.id}`}>
                <span>{plano.id}</span>
                <strong>{emReais(plano.valor)}</strong>
                <span>{plano.dias} dias</span>
              </Link>
            ))}
          </div>
        </article>
      </div>
      <p className="negocio__aviso">{AVISO_SEM_GARANTIA} O pagamento desta versão é simulado (ambiente de teste).</p>
    </section>
  )
}
