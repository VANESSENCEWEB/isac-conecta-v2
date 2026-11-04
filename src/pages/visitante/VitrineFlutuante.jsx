import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconeCoracao, IconePino } from '../../components/Icones.jsx'
import { useFavoritos } from '../../contexto/favoritos.js'
import useSalvarOuConvidar from '../../hooks/useSalvarOuConvidar.js'
import { buscarCategoria } from '../../dados/categorias.js'
import { buscarAnuncios, buscarDestaques } from '../../services/anuncios.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { formatarQuando } from '../../utils/formatarQuando.js'
import { escolherAnunciosDoTopo, prefereMenosMovimento } from '../../utils/topoDoInicio.js'
import GrupoAoVivo from './GrupoAoVivo.jsx'
import './VitrineFlutuante.css'

// =============================================================================
// VITRINE FLUTUANTE (o lado direito do topo da página inicial), como no mockup
// Atrás: três formas coloridas (verde, terracota e amarela) que mudam de forma devagar.
// Na frente: até 4 anúncios DE VERDADE, que estão no ar, flutuando.
// A cada poucos segundos os cards trocam de lugar, como uma vitrine girando.
// Acessibilidade:
//   • o botão "Pausar animação" fica no topo da página (Inicio.jsx) e chega aqui por "pausado";
//   • passar o mouse ou o teclado (foco) num card também pausa, para dar tempo de clicar;
//   • quem pediu "reduzir movimento" no aparelho vê tudo parado;
//   • a ordem para o leitor de tela é sempre a mesma (só a posição na tela muda).
// Se o banco não tiver anúncios suficientes, mostra o "grupo ao vivo" no lugar.
// =============================================================================

// Tempo (em milissegundos) que cada arrumação fica parada antes de os cards trocarem de lugar.
const TEMPO_DE_CADA_GIRO = 5000

// Um card flutuante: foto, coração, categoria, título, preço e bairro.
// Recebe o anúncio, o lugar onde ele está agora (0 a 3) e o coração (salvo e o que fazer ao tocar).
// Devolve o item da lista.
function CardFlutuante({ anuncio, lugar, salvo, onSalvar }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const foto = anuncio.fotos[0]

  return (
    <li className={`flutuante__card flutuante__card--lugar-${lugar}`}>
      {/* O "boia" é quem sobe e desce devagar; o li é quem troca de lugar. */}
      <article className="flutuante__boia">
        <Link className="flutuante__link" to={`/anuncio/${anuncio.id}`}>
          <span className={`flutuante__foto flutuante__foto--${categoria.circulo}`}>
            {foto ? <img src={foto} alt="" loading="lazy" /> : <img className="flutuante__icone" src={categoria.icone} alt="" />}
          </span>
          <span className="flutuante__info">
            <span className={`flutuante__categoria flutuante__categoria--${categoria.circulo}`}>{categoria.selo}</span>
            <span className="flutuante__titulo">{anuncio.titulo}</span>
            <span className="flutuante__linha">
              <span className="flutuante__preco">
                {preco.principal}
                {preco.sufixo ? <small>{preco.sufixo}</small> : null}
              </span>
              <span className="flutuante__bairro">
                <IconePino />
                {anuncio.bairro || 'Cabo'}
                <span className="flutuante__quando"> · {formatarQuando(anuncio.horasAtras)}</span>
              </span>
            </span>
          </span>
        </Link>
        <button
          className="flutuante__coracao"
          type="button"
          aria-pressed={salvo}
          aria-label={salvo ? `Remover dos salvos: ${anuncio.titulo}` : `Salvar: ${anuncio.titulo}`}
          onClick={() => onSalvar(anuncio.id)}
        >
          <IconeCoracao preenchido={salvo} />
        </button>
      </article>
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
// Recebe "pausado" (o botão Pausar animação da página).
// Devolve o bloco.
export default function VitrineFlutuante({ pausado = false }) {
  const { estaFavorito } = useFavoritos()
  // Coração: salva, ou leva o visitante ao convite "Entre para ver seus salvos".
  const aoTocarNoCoracao = useSalvarOuConvidar()
  const [parado] = useState(prefereMenosMovimento)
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
      {/* As três formas coloridas do fundo (só enfeite). */}
      <span className="flutuante__forma flutuante__forma--verde" aria-hidden="true" />
      <span className="flutuante__forma flutuante__forma--terracota" aria-hidden="true" />
      <span className="flutuante__forma flutuante__forma--amarela" aria-hidden="true" />

      {carga.pronta ? (
        <ul className="flutuante__lista">
          {anuncios.map((anuncio, posicao) => (
            <CardFlutuante
              key={anuncio.id}
              anuncio={anuncio}
              lugar={(posicao + giro) % total}
              salvo={estaFavorito(anuncio.id)}
              onSalvar={aoTocarNoCoracao}
            />
          ))}
        </ul>
      ) : (
        <CardsCarregando />
      )}
    </section>
  )
}
