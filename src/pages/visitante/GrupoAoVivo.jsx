import { useEffect, useState } from 'react'
import usePrefereMenosMovimento from '../../components/motion/usePrefereMenosMovimento.js'
import './GrupoAoVivo.css'

// =============================================================================
// GRUPO AO VIVO (em "Como funciona", na página inicial)
// Mostra, em 10 segundos, o que o ISAC Conecta faz:
//   1. as mensagens chegam no grupo do bairro, uma a uma;
//   2. a IA passa lendo;
//   3. a mensagem sai e, no mesmo lugar, entra o anúncio arrumado
//      (no lugar da conversa entra o aviso "Só conversa · fica fora da vitrine").
// Depois recomeça. Tudo é fictício (nomes, bairros e telefones de exemplo).
//
// TAMANHO FIXO: cada mensagem ocupa sempre o mesmo espaço (balão e anúncio ficam
// um em cima do outro, na mesma "vaga"). Nada cresce nem encolhe durante a animação,
// então a página não "pula".
// Acessibilidade: botão de pausar, e quem pediu menos movimento vê o resultado parado.
// =============================================================================

// As 4 mensagens do grupo. "anuncio" é o que a IA monta; sem "anuncio" é só conversa.
const MENSAGENS = [
  { id: 'bomdia', autor: 'Cida', texto: 'Bom dia, vizinhança! ☀️' },
  {
    id: 'fogao',
    autor: 'Marcos',
    texto: 'vendo fogão 4 bocas seminovo 250 reais, retirar na vila social',
    anuncio: { categoria: 'produtos', selo: 'Produto', titulo: 'Fogão 4 bocas seminovo', preco: 'R$ 250', bairro: 'Vila Social' },
  },
  {
    id: 'iphone',
    autor: '+55 81 9••••-••••',
    texto: 'iphone 13 por 900 🔥 só pix antes, entrego depois',
    anuncio: { categoria: 'alerta', selo: 'Possível golpe', titulo: 'Vai para a equipe do ISAC conferir', preco: 'Pix adiantado', bairro: 'não publicado' },
  },
  {
    id: 'vaga',
    autor: 'Seu Zé',
    texto: 'precisa-se de ajudante de cozinha, seg a sex, no centro',
    anuncio: { categoria: 'vagas', selo: 'Vaga', titulo: 'Ajudante de cozinha', preco: 'Seg a sex', bairro: 'Centro' },
  },
]

// Quanto dura cada fase, em milissegundos, e qual vem depois.
const DURACAO = { chegando: 2600, lendo: 1500, organizado: 4800, saindo: 600 }
const PROXIMA = { chegando: 'lendo', lendo: 'organizado', organizado: 'saindo', saindo: 'chegando' }

// Os números do resumo, contados a partir da lista (se a lista mudar, o texto acompanha).
const TOTAL_ANUNCIOS = MENSAGENS.filter((mensagem) => mensagem.anuncio && mensagem.anuncio.categoria !== 'alerta').length
const TOTAL_ALERTAS = MENSAGENS.filter((mensagem) => mensagem.anuncio?.categoria === 'alerta').length

// O texto do estado, ao lado do nome do grupo.
// Recebe a fase.
// Devolve o texto.
function textoDoEstado(fase) {
  if (fase === 'lendo') return 'IA lendo as mensagens…'
  if (fase === 'organizado') return 'Organizado pelo ISAC Conecta'
  return `${MENSAGENS.length} mensagens novas`
}

// Uma mensagem do grupo, numa vaga de altura fixa.
// Recebe a mensagem e a posição (para a ordem de chegada e de troca).
// Devolve o item da lista. Na fase "organizado", o CSS troca o balão pelo anúncio
// (ou apaga a conversa), sem mudar a altura da vaga.
function Mensagem({ mensagem, posicao }) {
  const tipo = mensagem.anuncio ? `grupo__item--${mensagem.anuncio.categoria}` : 'grupo__item--conversa'

  return (
    <li className={`grupo__item ${tipo}`} style={{ '--ordem': posicao }}>
      {/* A mensagem como chegou no grupo */}
      <div className="grupo__balao">
        <span className="grupo__autor">{mensagem.autor}</span>
        <span className="grupo__texto">{mensagem.texto}</span>
      </div>

      {mensagem.anuncio ? (
        // O anúncio que a IA montou com ela (aparece no mesmo lugar do balão)
        <div className="grupo__anuncio">
          <span className="grupo__selo">{mensagem.anuncio.selo}</span>
          <strong>{mensagem.anuncio.titulo}</strong>
          <span className="grupo__linha">
            <span className="grupo__preco">{mensagem.anuncio.preco}</span>
            <span>{mensagem.anuncio.bairro}</span>
          </span>
        </div>
      ) : (
        // Conversa: não vira anúncio. No lugar do balão aparece o aviso, ocupando a vaga inteira.
        <div className="grupo__fora">
          <strong>Só conversa</strong>
          <span>Fica no grupo, fora da vitrine</span>
        </div>
      )}
    </li>
  )
}

// Ícones do botão de pausar e continuar.
function IconePausar() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6v12M15 6v12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

function IconeContinuar() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.5v13l10-6.5z" fill="currentColor" />
    </svg>
  )
}

// O palco animado do "Como funciona".
// Não recebe propriedades.
// Devolve o bloco, com o botão de pausar no topo.
export default function GrupoAoVivo() {
  const parado = usePrefereMenosMovimento()
  const [pausado, setPausado] = useState(false)
  const [faseAnimada, setFase] = useState('chegando')
  // Quem pediu menos movimento vê direto o resultado (anúncios prontos), parado.
  const fase = parado ? 'organizado' : faseAnimada

  // Passa para a próxima fase depois do tempo dela (a não ser que esteja pausado ou parado).
  useEffect(() => {
    if (parado || pausado) {
      return undefined
    }

    const relogio = window.setTimeout(() => setFase((atual) => PROXIMA[atual]), DURACAO[faseAnimada])
    return () => window.clearTimeout(relogio)
  }, [faseAnimada, pausado, parado])

  return (
    <figure className={`grupo grupo--${fase}${pausado ? ' grupo--pausado' : ''}`}>
      <div className="grupo__topo">
        <div className="grupo__titulo">
          <span className="grupo__nome">Grupo do bairro</span>
          <span className="grupo__estado" aria-live="polite">{textoDoEstado(fase)}</span>
        </div>

        {parado ? null : (
          <button
            type="button"
            className="grupo__pausar"
            onClick={() => setPausado((atual) => !atual)}
            aria-pressed={pausado}
            aria-label={pausado ? 'Continuar animação' : 'Pausar animação'}
          >
            {pausado ? <IconeContinuar /> : <IconePausar />}
          </button>
        )}
      </div>

      <ul className="grupo__lista">
        {MENSAGENS.map((mensagem, posicao) => (
          <Mensagem key={mensagem.id} mensagem={mensagem} posicao={posicao} />
        ))}
      </ul>

      <span className="grupo__leitura" aria-hidden="true" />

      <figcaption className="grupo__resumo">
        {MENSAGENS.length} mensagens viraram {TOTAL_ANUNCIOS} anúncios e {TOTAL_ALERTAS} alerta de golpe
      </figcaption>
    </figure>
  )
}
