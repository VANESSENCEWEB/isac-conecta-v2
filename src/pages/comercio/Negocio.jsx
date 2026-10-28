import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeVerificado } from '../../components/Icones.jsx'
import { buscarMeuPedidoDeSelo, listarMeusDestaques } from '../../services/comercio.js'
import {
  AVISO_SEM_GARANTIA,
  dataCurta,
  emReais,
  PLANOS_DE_DESTAQUE,
  situacaoDoDestaque,
} from '../../utils/comercio.js'
import { BotaoComprovante } from './Comprovante.jsx'
import './Comercio.css'

// O que cada plano inclui (RF24).
const INCLUI_GRATIS = ['Publicar com a ajuda da IA', 'Aparecer na vitrine do bairro', 'Contato direto pelo WhatsApp']
const INCLUI_DESTAQUE = ['Tudo do Grátis', 'Lugar no carrossel "Em destaque", no topo da vitrine', 'Selo "Destaque" no anúncio']

// Os planos lado a lado: Grátis × Destaque.
// Não recebe propriedades.
// Devolve a seção.
function Planos() {
  return (
    <section className="negocio__planos" aria-labelledby="titulo-planos">
      <h2 id="titulo-planos">Planos</h2>
      <div className="negocio__lado-a-lado">
        <article className="plano">
          <h3>Grátis</h3>
          <p className="plano__preco">R$ 0</p>
          <ul>{INCLUI_GRATIS.map((item) => <li key={item}>{item}</li>)}</ul>
          <p className="plano__nota">É o que você já usa.</p>
        </article>
        <article className="plano plano--destaque">
          <h3>Destaque</h3>
          <p className="plano__preco">
            {PLANOS_DE_DESTAQUE.map((plano) => `${plano.id} ${emReais(plano.valor)}`).join(' · ')}
          </p>
          <ul>{INCLUI_DESTAQUE.map((item) => <li key={item}>{item}</li>)}</ul>
          <Link className="botao botao--destaque" to="/negocio/destaque">Contratar destaque</Link>
        </article>
      </div>
      <p className="negocio__aviso">{AVISO_SEM_GARANTIA} O pagamento desta versão é simulado (ambiente de teste).</p>
    </section>
  )
}

// A situação do selo Verificado no topo da página.
// Recebe o último pedido (ou null).
// Devolve o cartão.
function CartaoSelo({ pedido }) {
  if (pedido?.status === 'aprovado') {
    return (
      <p className="negocio__selo negocio__selo--ok">
        <IconeVerificado />
        <span><strong>{pedido.nome_comercio}</strong> é um comércio verificado pelo ISAC.</span>
      </p>
    )
  }

  return (
    <p className="negocio__selo">
      <span>
        {pedido?.status === 'em_analise' ? 'Seu pedido do selo Verificado está em análise.' : 'Ainda sem o selo Verificado.'}
      </span>
      <Link to="/negocio/selo">{pedido?.status === 'em_analise' ? 'Acompanhar' : 'Pedir o selo'}</Link>
    </p>
  )
}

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

// Área do comércio (/negocio): selo, planos e o status dos destaques (RF24, RF27).
// Não recebe propriedades.
// Devolve a página.
export default function Negocio() {
  const [carga, setCarga] = useState({ pronta: false, destaques: [], pedido: null, erro: '' })

  // Busca os destaques e o pedido do selo ao abrir.
  useEffect(() => {
    let viva = true

    Promise.all([listarMeusDestaques(), buscarMeuPedidoDeSelo()]).then(([destaques, selo]) => {
      if (viva) {
        setCarga({ pronta: true, destaques: destaques.destaques, pedido: selo.pedido, erro: destaques.erro || selo.erro })
      }
    })

    return () => {
      viva = false
    }
  }, [])

  return (
    <CascaPagina>
      <main className="negocio">
        <header className="negocio__cabeca">
          <p className="negocio__olho">ÁREA DO COMÉRCIO</p>
          <h1>Meu negócio</h1>
          {carga.pronta ? <CartaoSelo pedido={carga.pedido} /> : null}
        </header>

        <Planos />

        <section aria-labelledby="titulo-meus-destaques" aria-busy={!carga.pronta}>
          <h2 id="titulo-meus-destaques">Meus destaques</h2>
          {carga.erro ? <Alerta tipo="erro" titulo="Não foi possível carregar">{carga.erro}</Alerta> : null}
          {carga.pronta && !carga.erro && carga.destaques.length === 0 ? (
            <p className="negocio__vazio">Você ainda não contratou nenhum destaque.</p>
          ) : null}
          <ul className="negocio__destaques">
            {carga.destaques.map((destaque) => <ItemDestaque key={destaque.id} destaque={destaque} />)}
          </ul>
        </section>
      </main>
    </CascaPagina>
  )
}
