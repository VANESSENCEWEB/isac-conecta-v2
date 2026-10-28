import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconePino, IconeVerificado } from '../../components/Icones.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { buscarAnuncios, buscarDestaques } from '../../services/anuncios.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { escolherAnunciosDoTopo } from '../../utils/topoDoInicio.js'
import GrupoAoVivo from './GrupoAoVivo.jsx'
import './VitrineFlutuante.css'

// =============================================================================
// VITRINE FLUTUANTE (o lado direito do topo da página inicial)
// Mostra anúncios DE VERDADE, que estão no ar, flutuando devagar.
// A cada poucos segundos os cards trocam de lugar, como uma vitrine girando.
// Acessibilidade:
//   • o botão "Pausar" para tudo;
//   • passar o mouse ou o teclado (foco) num card também pausa, para dar tempo de clicar;
//   • quem pediu "reduzir movimento" no aparelho vê os cards parados;
//   • a ordem para o leitor de tela é sempre a mesma (só a posição na tela muda).
// Se o banco não tiver anúncios suficientes, mostra o "grupo ao vivo" no lugar.
// =============================================================================

// Tempo (em milissegundos) que cada arrumação fica parada antes de os cards trocarem de lugar.
const TEMPO_DE_CADA_GIRO = 4500

// Diz se a pessoa pediu menos movimento (configuração de acessibilidade do aparelho).
// Não recebe argumentos.
// Devolve true ou false.
function prefereMenosMovimento() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

// Um card flutuante, que leva para o detalhe do anúncio.
// Recebe o anúncio e o lugar onde ele está agora (0 a 3).
// Devolve o item da lista.
function CardFlutuante({ anuncio, lugar }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const foto = anuncio.fotos[0]

  return (
    <li className={`flutuante__card flutuante__card--lugar-${lugar}`}>
      {/* O "boia" é quem sobe e desce devagar; o li é quem troca de lugar. */}
      <Link className="flutuante__boia" to={`/anuncio/${anuncio.id}`}>
        {foto ? (
          <span className="flutuante__foto">
            <img src={foto} alt="" loading="lazy" />
          </span>
        ) : null}
        <span className="flutuante__info">
          <span className={`flutuante__categoria flutuante__categoria--${categoria.circulo}`}>{categoria.nome}</span>
          <span className="flutuante__titulo">{anuncio.titulo}</span>
          <span className="flutuante__preco">
            {preco.principal}
            {preco.sufixo ? <small>{preco.sufixo}</small> : null}
          </span>
          <span className="flutuante__linha">
            <span className="flutuante__bairro">
              <IconePino />
              {anuncio.bairro || 'Cabo de Santo Agostinho'}
            </span>
            {anuncio.verificado ? (
              <span className="flutuante__verificado">
                <IconeVerificado />
                Verificado
              </span>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  )
}

// Os cards de "carregando" (sem texto, só o desenho do card).
// Não recebe propriedades.
// Devolve a lista.
function CardsCarregando() {
  return (
    <ul className="flutuante__lista" aria-hidden="true">
      {[0, 1, 2, 3].map((lugar) => (
        <li key={lugar} className={`flutuante__card flutuante__card--lugar-${lugar} flutuante__card--esqueleto`}>
          <span className="flutuante__boia" />
        </li>
      ))}
    </ul>
  )
}

// O palco do topo com os anúncios do bairro.
// Não recebe propriedades.
// Devolve o bloco, com o botão de pausar.
export default function VitrineFlutuante() {
  const [parado] = useState(prefereMenosMovimento)
  const [pausado, setPausado] = useState(false)
  const [emCima, setEmCima] = useState(false) // mouse ou foco dentro do palco
  const [giro, setGiro] = useState(0)
  const [carga, setCarga] = useState({ pronta: false, anuncios: [] })

  // Busca os destaques e os mais recentes, uma vez só.
  useEffect(() => {
    let viva = true

    Promise.all([buscarDestaques(), buscarAnuncios({ pagina: 0 })]).then(([destaques, recentes]) => {
      if (viva) {
        setCarga({ pronta: true, anuncios: escolherAnunciosDoTopo(destaques.anuncios, recentes.anuncios) })
      }
    })

    return () => {
      viva = false
    }
  }, [])

  const anuncios = carga.anuncios
  const total = anuncios.length
  const girando = !parado && !pausado && !emCima && total > 1

  // Troca os cards de lugar de tempos em tempos (a não ser que esteja pausado).
  useEffect(() => {
    if (!girando) {
      return undefined
    }

    const relogio = window.setTimeout(() => setGiro((atual) => atual + 1), TEMPO_DE_CADA_GIRO)
    return () => window.clearTimeout(relogio)
  }, [girando, giro])

  // Sem anúncios suficientes no banco: o "grupo ao vivo" explica o produto no lugar.
  if (carga.pronta && total < 2) {
    return <GrupoAoVivo />
  }

  const classes = ['flutuante']

  if (parado || pausado) {
    classes.push('flutuante--parado')
  }

  return (
    <section
      className={classes.join(' ')}
      aria-label="Anúncios no ar agora"
      onMouseEnter={() => setEmCima(true)}
      onMouseLeave={() => setEmCima(false)}
      onFocus={() => setEmCima(true)}
      onBlur={(evento) => {
        // Só "sai" quando o foco foi para fora do palco (não para outro card).
        if (!evento.currentTarget.contains(evento.relatedTarget)) {
          setEmCima(false)
        }
      }}
    >
      <span className="flutuante__brilho" aria-hidden="true" />

      {carga.pronta ? (
        <ul className="flutuante__lista">
          {anuncios.map((anuncio, posicao) => (
            <CardFlutuante key={anuncio.id} anuncio={anuncio} lugar={(posicao + giro) % total} />
          ))}
        </ul>
      ) : (
        <CardsCarregando />
      )}

      <p className="flutuante__aviso">
        <span className="flutuante__ponto" aria-hidden="true" />
        No ar agora<span className="flutuante__aviso-resto">, conferidos pela equipe do ISAC</span>
      </p>

      {parado || total < 2 ? null : (
        <button type="button" className="flutuante__pausar" onClick={() => setPausado((atual) => !atual)} aria-pressed={pausado}>
          {pausado ? 'Continuar animação' : 'Pausar animação'}
        </button>
      )}
    </section>
  )
}
