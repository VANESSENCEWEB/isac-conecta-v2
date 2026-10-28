import { useEffect, useState } from 'react'
import './GrupoAoVivo.css'

// =============================================================================
// GRUPO AO VIVO (em "Como funciona", na página inicial)
// Mostra, em 10 segundos, o que o ISAC Conecta faz:
//   1. as mensagens chegam no grupo do bairro, uma a uma;
//   2. a IA passa lendo;
//   3. as conversas apagam e cada mensagem de venda vira um anúncio, no mesmo lugar.
// Depois recomeça. Tudo é fictício (nomes, bairros e telefones de exemplo).
// Acessibilidade: tem botão de pausar, e quem pediu "reduzir movimento" vê o resultado parado.
// =============================================================================

// As mensagens do grupo. "anuncio" é o que a IA monta; sem "anuncio" é conversa (some).
const MENSAGENS = [
  { id: 'bomdia', autor: 'Cida', texto: 'Bom dia, vizinhança! ☀️' },
  {
    id: 'fogao',
    autor: 'Marcos',
    texto: 'vendo fogão 4 bocas seminovo 250 reais, retirar na vila social',
    anuncio: { categoria: 'produtos', selo: 'Produto', titulo: 'Fogão 4 bocas seminovo', preco: 'R$ 250', bairro: 'Vila Social' },
  },
  { id: 'gato', autor: 'Bia', texto: 'alguém viu um gato cinza perto da praça?' },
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
    anuncio: { categoria: 'vagas', selo: 'Vaga', titulo: 'Ajudante de cozinha', preco: 'Salário a combinar', bairro: 'Centro' },
  },
]

// Quanto dura cada fase, em milissegundos.
const DURACAO = { chegando: 2900, lendo: 1500, organizado: 4800, saindo: 700 }
const PROXIMA = { chegando: 'lendo', lendo: 'organizado', organizado: 'saindo', saindo: 'chegando' }

// Diz se a pessoa pediu menos movimento (configuração de acessibilidade do aparelho).
// Não recebe argumentos.
// Devolve true ou false.
function prefereMenosMovimento() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

// Uma mensagem do grupo, que pode virar anúncio.
// Recebe a mensagem, a posição (para a ordem de chegada) e a fase atual.
// Devolve o item da lista.
function Mensagem({ mensagem, posicao, fase }) {
  const virou = fase === 'organizado' && mensagem.anuncio
  const sumiu = fase === 'organizado' && !mensagem.anuncio
  const classes = ['grupo__item']

  if (virou) {
    classes.push('grupo__item--anuncio', `grupo__item--${mensagem.anuncio.categoria}`)
  }

  if (sumiu) {
    classes.push('grupo__item--sumiu')
  }

  return (
    <li className={classes.join(' ')} style={{ '--ordem': posicao }}>
      {/* O "miolo" é o que encolhe até sumir quando a mensagem é só conversa. */}
      <div className="grupo__miolo">
      {/* A mensagem como chegou no grupo */}
      <div className="grupo__balao" aria-hidden={virou || sumiu}>
        <span className="grupo__autor">{mensagem.autor}</span>
        <span className="grupo__texto">{mensagem.texto}</span>
      </div>

      {/* O anúncio que a IA montou com ela */}
      {mensagem.anuncio ? (
        <div className="grupo__anuncio" aria-hidden={!virou}>
          <span className="grupo__selo">{mensagem.anuncio.selo}</span>
          <strong>{mensagem.anuncio.titulo}</strong>
          <span className="grupo__linha">
            <span className="grupo__preco">{mensagem.anuncio.preco}</span>
            <span>{mensagem.anuncio.bairro}</span>
          </span>
        </div>
      ) : null}
      </div>
    </li>
  )
}

// O palco animado do "Como funciona".
// Não recebe propriedades.
// Devolve o bloco, com o botão de pausar.
export default function GrupoAoVivo() {
  const [parado] = useState(prefereMenosMovimento)
  const [pausado, setPausado] = useState(false)
  const [fase, setFase] = useState(() => (prefereMenosMovimento() ? 'organizado' : 'chegando'))

  // Passa para a próxima fase depois do tempo dela (a não ser que esteja pausado).
  useEffect(() => {
    if (parado || pausado) {
      return undefined
    }

    const relogio = window.setTimeout(() => setFase((atual) => PROXIMA[atual]), DURACAO[fase])
    return () => window.clearTimeout(relogio)
  }, [fase, pausado, parado])

  const anuncios = MENSAGENS.filter((mensagem) => mensagem.anuncio && mensagem.anuncio.categoria !== 'alerta').length
  const alertas = MENSAGENS.filter((mensagem) => mensagem.anuncio?.categoria === 'alerta').length

  return (
    <figure className={`grupo grupo--${fase}${pausado ? ' grupo--pausado' : ''}`}>
      <div className="grupo__topo">
        <span className="grupo__nome">Grupo do bairro</span>
        <span className="grupo__estado" aria-live="polite">
          {fase === 'lendo' ? 'IA lendo as mensagens…' : fase === 'organizado' ? 'Organizado pelo ISAC Conecta' : `${MENSAGENS.length} mensagens novas`}
        </span>
      </div>

      <ul className="grupo__lista">
        {MENSAGENS.map((mensagem, posicao) => (
          <Mensagem key={mensagem.id} mensagem={mensagem} posicao={posicao} fase={fase} />
        ))}
      </ul>

      <span className="grupo__leitura" aria-hidden="true" />

      <figcaption className="grupo__resumo">
        {MENSAGENS.length} mensagens viraram {anuncios} anúncios e {alertas} alerta de golpe
      </figcaption>

      {parado ? null : (
        <button type="button" className="grupo__pausar" onClick={() => setPausado((atual) => !atual)} aria-pressed={pausado}>
          {pausado ? 'Continuar animação' : 'Pausar animação'}
        </button>
      )}
    </figure>
  )
}
