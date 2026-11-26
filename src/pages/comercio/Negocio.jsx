import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeVerificado } from '../../components/Icones.jsx'
import NumeroAnimado from '../../components/painel/NumeroAnimado.jsx'
import { buscarMeuPedidoDeSelo, listarMeusAnunciosNoAr, listarMeusDestaques } from '../../services/comercio.js'
import { situacaoDoDestaque } from '../../utils/comercio.js'
import { destaqueEstaValendo } from '../../utils/converterAnuncio.js'
import MeusDestaques from './MeusDestaques.jsx'
import MeusProdutos from './MeusProdutos.jsx'
import PaginaPropria from './PaginaPropria.jsx'
import Planos from './Planos.jsx'
import VitrineDoDestaque from './VitrineDoDestaque.jsx'
import './Comercio.css'
import './Motion.css'

// A situação do selo Verificado, dentro do topo verde.
// Recebe o último pedido (ou null).
// Devolve a linha do selo.
function SituacaoDoSelo({ pedido }) {
  if (pedido?.status === 'aprovado') {
    return (
      <p className="heroi__selo">
        <IconeVerificado />
        <span><strong>{pedido.nome_comercio}</strong> é um comércio verificado pelo ISAC.</span>
      </p>
    )
  }

  const emAnalise = pedido?.status === 'em_analise'

  return (
    <p className="heroi__selo">
      <span>{emAnalise ? 'Seu pedido do selo Verificado está em análise.' : 'Ainda sem o selo Verificado.'}</span>
      <Link to="/negocio/selo">{emAnalise ? 'Acompanhar' : 'Pedir o selo'}</Link>
    </p>
  )
}

// Os três números do negócio, contando de zero até o valor.
// Recebe a lista [{ rotulo, valor }].
// Devolve a faixa de números.
function Numeros({ numeros }) {
  return (
    <dl className="numeros">
      {numeros.map((numero, posicao) => (
        <div key={numero.rotulo} style={{ '--ordem': posicao }}>
          <dt>{numero.rotulo}</dt>
          <dd><NumeroAnimado valor={numero.valor} /></dd>
        </div>
      ))}
    </dl>
  )
}

// Busca tudo que a página mostra: destaques, selo e anúncios no ar.
// Não recebe argumentos.
// Devolve { pronta, destaques, produtos, pedido, erro }.
function useDadosDoNegocio() {
  const [carga, setCarga] = useState({ pronta: false, destaques: [], produtos: [], pedido: null, erro: '' })

  useEffect(() => {
    let viva = true

    Promise.all([listarMeusDestaques(), buscarMeuPedidoDeSelo(), listarMeusAnunciosNoAr()]).then(([destaques, selo, anuncios]) => {
      if (viva) {
        setCarga({
          pronta: true,
          destaques: destaques.destaques,
          produtos: anuncios.anuncios,
          pedido: selo.pedido,
          erro: destaques.erro || selo.erro || anuncios.erro,
        })
      }
    })

    return () => {
      viva = false
    }
  }, [])

  return carga
}

// Área do comércio (/negocio): topo animado, números, produtos, planos e destaques (RF24, RF27).
// Não recebe propriedades.
// Devolve a página.
export default function Negocio() {
  const { pronta, destaques, produtos, pedido, erro } = useDadosDoNegocio()
  const emAnalise = destaques.filter((destaque) => destaque.status === 'em_analise')
  const idsEmAnalise = new Set(emAnalise.map((destaque) => destaque.anuncio_id))
  // Na animação, usa de preferência um anúncio com foto que ainda não está em destaque.
  const semDestaque = produtos.filter((produto) => !destaqueEstaValendo(produto.destaqueAte))
  const produtoDaAnimacao = semDestaque.find((produto) => produto.foto) || semDestaque[0] || produtos[0]

  const numeros = [
    { rotulo: 'Anúncios no ar', valor: produtos.length },
    { rotulo: 'Em destaque', valor: destaques.filter((destaque) => ['ativo', 'agendado'].includes(situacaoDoDestaque(destaque).id)).length },
    { rotulo: 'Em análise', valor: emAnalise.length },
  ]

  return (
    <CascaPagina>
      <main className="negocio">
        <section className="heroi" aria-labelledby="titulo-negocio">
          <div className="heroi__texto">
            <p className="heroi__olho">ÁREA DO COMÉRCIO</p>
            <h1 id="titulo-negocio">Meu negócio</h1>
            <p className="heroi__frase">
              Coloque o que você quer vender <em>no topo</em> da vitrine do bairro.
            </p>
            {pronta ? <SituacaoDoSelo pedido={pedido} /> : null}
            <Link className="botao botao--destaque heroi__botao" to="/negocio/destaque">Contratar destaque</Link>
          </div>
          <VitrineDoDestaque produto={produtoDaAnimacao} />
        </section>

        {pronta && !erro ? <Numeros numeros={numeros} /> : null}

        <MeusProdutos produtos={produtos} idsEmAnalise={idsEmAnalise} pronta={pronta} />
        <Planos />
        <PaginaPropria nome={pedido?.status === 'aprovado' ? pedido.nome_comercio : ''} />
        <MeusDestaques destaques={destaques} erro={erro} pronta={pronta} />
      </main>
    </CascaPagina>
  )
}
