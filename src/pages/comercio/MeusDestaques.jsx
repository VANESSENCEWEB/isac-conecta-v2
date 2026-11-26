import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import { dataCurta, emReais, situacaoDoDestaque } from '../../utils/comercio.js'
import { BotaoComprovante } from './Comprovante.jsx'

// Um destaque na lista "Meus destaques": anúncio, plano, situação e as ações.
// Recebe o destaque.
// Devolve o item da lista.
function ItemDestaque({ destaque }) {
  const situacao = situacaoDoDestaque(destaque)
  const titulo = destaque.anuncios?.titulo || 'Anúncio apagado'
  const podeRenovar = ['ativo', 'agendado', 'expirado'].includes(situacao.id) && destaque.anuncios

  return (
    <li className={`destaque-item destaque-item--${situacao.classe}`}>
      <div className="destaque-item__topo">
        <span className={`destaque-item__selo destaque-item__selo--${situacao.classe}`}>{situacao.texto}</span>
        <span>{destaque.plano} · {emReais(destaque.valor)}</span>
      </div>
      <h3>{titulo}</h3>
      <p className="destaque-item__datas">
        Contratado em {dataCurta(destaque.criado_em)}
        {destaque.inicio && destaque.fim ? ` · no ar de ${dataCurta(destaque.inicio)} a ${dataCurta(destaque.fim)}` : ''}
      </p>
      {destaque.motivo ? <p className="destaque-item__motivo">Motivo: {destaque.motivo}</p> : null}
      <div className="destaque-item__acoes">
        <BotaoComprovante destaque={destaque} titulo={titulo} />
        {podeRenovar ? (
          <Link className="botao botao--secundario" to={`/negocio/destaque?anuncio=${destaque.anuncio_id}`}>Renovar</Link>
        ) : null}
      </div>
    </li>
  )
}

// "Meus destaques": a situação e o histórico (RF27).
// Recebe os destaques, o erro e se a busca já terminou.
// Devolve a seção.
export default function MeusDestaques({ destaques, erro, pronta }) {
  return (
    <section className="negocio__secao" aria-labelledby="titulo-meus-destaques" aria-busy={!pronta}>
      <div className="negocio__titulo-secao">
        <h2 id="titulo-meus-destaques">Meus destaques</h2>
      </div>
      {erro ? <Alerta tipo="erro" titulo="Não foi possível carregar">{erro}</Alerta> : null}
      {pronta && !erro && destaques.length === 0 ? (
        <p className="negocio__vazio">Você ainda não contratou nenhum destaque.</p>
      ) : null}
      <ul className="negocio__destaques">
        {destaques.map((destaque) => <ItemDestaque key={destaque.id} destaque={destaque} />)}
      </ul>
    </section>
  )
}
