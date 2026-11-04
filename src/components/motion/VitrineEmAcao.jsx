import { useEffect, useRef, useState } from 'react'
import { categorias } from '../../dados/categorias.js'
import {
  ESTADO_INICIAL,
  ESTADO_PARADO,
  EXEMPLOS_DA_VITRINE,
  FASES,
  proximoMomento,
  trechosComDestaque,
} from './roteiroVitrine.js'
import usePrefereMenosMovimento from './usePrefereMenosMovimento.js'
import './VitrineEmAcao.css'

// As três etapas do topo do card (acendem conforme a fase).
const ETAPAS = [
  { rotulo: 'Grupo', ate: 'digitando' },
  { rotulo: 'IA lê', ate: 'lendo' },
  { rotulo: 'Vitrine', ate: 'card' },
]

// Diz se o card está aparecendo na tela (para não gastar bateria animando fora da vista).
// Recebe a referência do elemento.
// Devolve true quando pelo menos um pedacinho está visível.
function useEstaNaTela(ref) {
  const [naTela, setNaTela] = useState(true)

  useEffect(() => {
    const elemento = ref.current
    if (!elemento || !('IntersectionObserver' in window)) {
      return undefined
    }

    const observador = new IntersectionObserver(([entrada]) => setNaTela(entrada.isIntersecting))
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [ref])

  return naTela
}

// Faz a animação andar sozinha, seguindo o roteiro.
// Recebe se ela deve rodar agora.
// Devolve o estado atual { exemplo, fase, letras }.
function useRoteiro(rodando) {
  const [estado, setEstado] = useState(ESTADO_INICIAL)

  useEffect(() => {
    if (!rodando) {
      return undefined
    }

    const { estado: seguinte, espera } = proximoMomento(estado)
    const relogio = window.setTimeout(() => setEstado(seguinte), espera)
    return () => window.clearTimeout(relogio)
  }, [estado, rodando])

  return estado
}

// O texto da mensagem: sendo digitado (pedaço) ou completo com as partes que a IA achou marcadas.
// Recebe o exemplo, quantas letras já apareceram e se a IA já leu.
// Devolve o parágrafo.
function TextoDaMensagem({ exemplo, letras, lida }) {
  const letrasDoTexto = Array.from(exemplo.texto)

  if (!lida) {
    return (
      <p className="vitrine-acao__texto">
        {letrasDoTexto.slice(0, letras).join('')}
        <span className="vitrine-acao__cursor" />
      </p>
    )
  }

  return (
    <p className="vitrine-acao__texto">
      {trechosComDestaque(exemplo.texto, exemplo.destaques).map((trecho, posicao) =>
        trecho.marcado ? <mark key={posicao}>{trecho.texto}</mark> : <span key={posicao}>{trecho.texto}</span>,
      )}
    </p>
  )
}

// Card verde da página inicial: mostra, em movimento, a ideia do ISAC Conecta.
// Uma mensagem chega no grupo → a IA lê e acha categoria, preço e bairro →
// vira um anúncio arrumado → entra na vitrine ("No ar"). São 3 exemplos em loop.
// Para quem pediu menos movimento, fica parado no resultado final (o anúncio pronto).
// Pausa sozinho quando sai da tela ou a aba fica escondida.
// Não recebe propriedades.
// Devolve a figura (o leitor de tela ouve uma descrição curta, não cada letra).
export default function VitrineEmAcao() {
  const caixaRef = useRef(null)
  const parado = usePrefereMenosMovimento()
  const naTela = useEstaNaTela(caixaRef)
  const animado = useRoteiro(!parado && naTela)
  const estado = parado ? ESTADO_PARADO : animado

  const exemplo = EXEMPLOS_DA_VITRINE[estado.exemplo]
  const categoria = categorias.find((item) => item.id === exemplo.categoria)
  const degrau = FASES.indexOf(estado.fase)
  const lida = degrau >= 1

  return (
    <figure
      ref={caixaRef}
      className={`vitrine-acao vitrine-acao--${estado.fase}`}
      role="img"
      aria-label="Animação: uma mensagem chega no grupo do bairro, a IA lê, organiza e ela vira um anúncio arrumado na vitrine do ISAC Conecta."
    >
      <div className="vitrine-acao__palco" aria-hidden="true">
        <span className="vitrine-acao__aurora vitrine-acao__aurora--1" />
        <span className="vitrine-acao__aurora vitrine-acao__aurora--2" />

        <ol className="vitrine-acao__etapas">
          {ETAPAS.map((etapa, posicao) => (
            <li key={etapa.rotulo} className={posicao <= degrau ? 'vitrine-acao__etapa--acesa' : undefined}>
              {etapa.rotulo}
            </li>
          ))}
        </ol>

        {/* "key" muda a cada exemplo: os elementos nascem de novo e as animações recomeçam. */}
        <div className="vitrine-acao__bolha" key={`bolha-${estado.exemplo}`}>
          <span className="vitrine-acao__nome">{exemplo.nome} · Grupo do bairro</span>
          <TextoDaMensagem exemplo={exemplo} letras={estado.letras} lida={lida} />
          <span className="vitrine-acao__scanner" />
        </div>

        <ul className="vitrine-acao__chips" key={`chips-${estado.exemplo}`}>
          <li style={{ '--ordem': 0 }}>{exemplo.rotuloCategoria}</li>
          <li style={{ '--ordem': 1 }}>{exemplo.preco}</li>
          <li style={{ '--ordem': 2 }}>{exemplo.bairro}</li>
        </ul>

        <div className="vitrine-acao__pilha">
          <span />
          <span />
        </div>

        <div className="vitrine-acao__card" key={`card-${estado.exemplo}`}>
          <span className={`vitrine-acao__circulo vitrine-acao__circulo--${categoria?.circulo || 'todos'}`}>
            {categoria ? <img src={categoria.icone} alt="" width="26" height="26" /> : null}
          </span>
          <span className="vitrine-acao__info">
            <small>{exemplo.rotuloCategoria}</small>
            <strong>{exemplo.titulo}</strong>
            <span>
              <b>{exemplo.preco}</b> · {exemplo.bairro}
            </span>
          </span>
          <span className="vitrine-acao__no-ar">✓ No ar</span>
        </div>
      </div>
    </figure>
  )
}
