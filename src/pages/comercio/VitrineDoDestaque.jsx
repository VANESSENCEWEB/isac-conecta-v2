import { useEffect, useState } from 'react'
import { IconeEstrela } from '../../components/Icones.jsx'
import usePrefereMenosMovimento from '../../components/motion/usePrefereMenosMovimento.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import FotoDoProduto from './FotoDoProduto.jsx'

// As 4 cenas da animação, na ordem. O texto aparece embaixo do palco.
const CENAS = [
  { titulo: 'Na lista', texto: 'Seu anúncio está na vitrine, junto com os outros.' },
  { titulo: 'Você destaca', texto: 'Escolhe o anúncio e o plano.' },
  { titulo: 'Sobe ao topo', texto: 'Aprovado pela equipe, ele vai para "Em destaque".' },
  { titulo: 'Em evidência', texto: 'Com o selo "Destaque", no topo da vitrine.' },
]

const TEMPO_DA_CENA = 2400

// Usado quando a pessoa ainda não tem anúncio no ar.
const PRODUTO_DE_EXEMPLO = { titulo: 'Seu produto aqui', preco: null, tipoPreco: 'a_combinar', categoria: 'produtos', foto: '' }

// Troca de cena sozinho, em volta (0, 1, 2, 3, 0...).
// Recebe se a animação está parada (pausa ou "menos animação").
// Devolve [cena, escolherCena].
function useCenas(parada) {
  const [cena, setCena] = useState(0)

  useEffect(() => {
    if (parada) {
      return undefined
    }

    const relogio = window.setTimeout(() => setCena((atual) => (atual + 1) % CENAS.length), TEMPO_DA_CENA)
    return () => window.clearTimeout(relogio)
  }, [cena, parada])

  return [cena, setCena]
}

// Uma vitrine em miniatura que mostra o anúncio subindo para o destaque.
// Recebe o produto da pessoa (ou nada, para usar o exemplo).
// Devolve o palco animado, com passos clicáveis e botão de pausar.
export default function VitrineDoDestaque({ produto }) {
  const menosMovimento = usePrefereMenosMovimento()
  const [pausada, setPausada] = useState(false)
  const [cena, escolherCena] = useCenas(pausada || menosMovimento)
  // Com "menos animação", mostra direto o resultado final.
  const cenaNaTela = menosMovimento ? 3 : cena
  const item = produto || PRODUTO_DE_EXEMPLO
  const preco = formatarPreco(item)

  return (
    <figure className={`palco palco--cena-${cenaNaTela}`}>
      {/* O desenho é só ilustração: o leitor de tela lê a legenda e os passos abaixo. */}
      <div className="palco__tela" aria-hidden="true">
        <p className="palco__rotulo palco__rotulo--topo">
          <IconeEstrela /> Em destaque
        </p>
        <div className="palco__vaga" />
        <p className="palco__rotulo palco__rotulo--lista">Perto de você</p>
        <div className="palco__vizinho palco__vizinho--1"><i /><span /></div>
        <div className="palco__vizinho palco__vizinho--2"><i /><span /></div>
        <div className="palco__vizinho palco__vizinho--3"><i /><span /></div>

        {/* O seu anúncio: é este cartão que voa da lista para o topo. */}
        <div className="palco__meu">
          <span className="palco__brilho" />
          <FotoDoProduto produto={item} />
          <span className="palco__texto">
            <strong>{item.titulo}</strong>
            <span>{preco.principal}{preco.sufixo}</span>
          </span>
          <span className="palco__selo">Destaque</span>
        </div>

        <span className="palco__toque" />
        {[1, 2, 3, 4, 5, 6].map((numero) => (
          <span key={numero} className={`palco__faisca palco__faisca--${numero}`} />
        ))}
      </div>

      <figcaption className="palco__legenda">{CENAS[cenaNaTela].texto}</figcaption>

      {menosMovimento ? null : (
        <div className="palco__controles">
          {CENAS.map((passo, posicao) => (
            <button
              key={passo.titulo}
              type="button"
              className={posicao === cenaNaTela ? 'palco__passo palco__passo--atual' : 'palco__passo'}
              aria-label={`Passo ${posicao + 1}: ${passo.titulo}`}
              aria-current={posicao === cenaNaTela ? 'step' : undefined}
              onClick={() => { escolherCena(posicao); setPausada(true) }}
            >
              <span />
            </button>
          ))}
          <button type="button" className="palco__pausa" onClick={() => setPausada((atual) => !atual)}>
            {pausada ? 'Continuar' : 'Pausar'}
          </button>
        </div>
      )}
    </figure>
  )
}
