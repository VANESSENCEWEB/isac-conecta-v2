import { useEffect, useState } from 'react'
import usePrefereMenosMovimento from '../motion/usePrefereMenosMovimento.js'
import {
  CODIGO_ANTIGO,
  CODIGO_NOVO,
  FASE_PARADA,
  codigoDigitado,
  duracaoDaFase,
  intervaloDaLetra,
  passoDaFase,
  proximaFase,
} from '../../utils/cicloDaChave.js'
import './ChaveReserva.css'

// =============================================================================
// CHAVE RESERVA (animação da tela Esqueci minha senha, só no computador)
// Mesmo quadro verde da animação do Entrar (MapaDoBairro). Conta a recuperação:
// o código é digitado, vai até o cadeado, o cadeado abre e nasce um código novo.
//   • O título e os 3 passos embaixo são texto de verdade (o leitor de tela lê).
//   • O desenho do meio é só enfeite (aria-hidden).
//   • Botão de pausar (WCAG 2.2.2: movimento com mais de 5 s precisa poder parar).
//   • "Reduzir movimento" (do aparelho ou do menu do site): mostra o fim, parado.
// Os códigos são INVENTADOS (veja utils/cicloDaChave.js).
// =============================================================================

// Os 3 passos da legenda, na ordem da história.
const PASSOS = [
  { numero: 1, texto: 'Telefone + código que você anotou' },
  { numero: 2, texto: 'Você cria a senha nova' },
  { numero: 3, texto: 'Nasce um código novo para anotar' },
]

// Controla a fase da história e quantas letras do código já apareceram.
// Recebe se a animação está parada (pausa ou menos movimento).
// Devolve { fase, letras }.
function useCicloDaChave(parado) {
  const [fase, setFase] = useState('digitando')
  const [letras, setLetras] = useState(0)

  // Troca de fase quando o tempo da fase atual acaba.
  useEffect(() => {
    if (parado) {
      return undefined
    }

    const espera = setTimeout(() => {
      const proxima = proximaFase(fase)
      if (proxima === 'digitando') {
        setLetras(0)
      }
      setFase(proxima)
    }, duracaoDaFase(fase))

    // Ao pausar ou sair da tela, cancela a espera.
    return () => clearTimeout(espera)
  }, [fase, parado])

  // Na fase "digitando", mostra uma letra a mais a cada intervalo.
  useEffect(() => {
    if (parado || fase !== 'digitando' || letras >= CODIGO_ANTIGO.length) {
      return undefined
    }

    const espera = setTimeout(() => setLetras((atual) => atual + 1), intervaloDaLetra(CODIGO_ANTIGO))
    return () => clearTimeout(espera)
  }, [fase, letras, parado])

  return { fase, letras }
}

// Desenho do cadeado (a alça sobe e gira quando abre, pelo CSS).
// Não recebe propriedades.
function Cadeado() {
  return (
    <svg className="chave-reserva__cadeado" viewBox="0 0 120 130" width="120" height="130">
      <path
        className="chave-reserva__alca"
        d="M32 58V40a28 28 0 0 1 56 0v18"
        fill="none"
        stroke="currentColor"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <rect className="chave-reserva__corpo" x="14" y="56" width="92" height="68" rx="18" />
      <circle className="chave-reserva__furo" cx="60" cy="86" r="8" />
      <rect className="chave-reserva__furo" x="56" y="88" width="8" height="18" rx="4" />
    </svg>
  )
}

// Selo amarelo com o ✓ (aparece quando o cadeado abre).
function SeloOk() {
  return (
    <span className="chave-reserva__ok">
      <svg viewBox="0 0 24 24" width="22" height="22">
        <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

// Ícone do botão: dois tracinhos (pausar) ou triângulo (continuar).
// Recebe se está pausado.
function IconePausa({ pausado }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {pausado ? (
        <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
      ) : (
        <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  )
}

// Quadro verde com a animação, o título e os 3 passos.
// Não recebe propriedades.
// Devolve a <aside> (some no celular, pelo CSS).
export default function ChaveReserva() {
  const menosMovimento = usePrefereMenosMovimento()
  const [pausado, setPausado] = useState(false)
  const parado = menosMovimento || pausado
  const ciclo = useCicloDaChave(parado)

  // Com menos movimento, mostra o fim da história, com o código inteiro.
  const fase = menosMovimento ? FASE_PARADA : ciclo.fase
  const letras = menosMovimento ? CODIGO_ANTIGO.length : ciclo.letras
  const passoAtivo = passoDaFase(fase)

  // Classes do quadro: a fase (o CSS move cada peça) e, se for o caso, pausado ou parado.
  const classes = [
    'chave-reserva',
    `chave-reserva--${fase}`,
    pausado ? 'chave-reserva--pausado' : '',
    menosMovimento ? 'chave-reserva--parado' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <aside className={classes} aria-labelledby="titulo-chave-reserva">
      <div className="chave-reserva__topo">
        <p className="chave-reserva__olho">Como funciona</p>
        <h2 id="titulo-chave-reserva">Sua conta de volta em poucos minutos.</h2>
      </div>

      {/* O desenho: só enfeite, o leitor de tela pula. */}
      <div className="chave-reserva__palco" aria-hidden="true">
        <div className="chave-reserva__anel" />
        <div className="chave-reserva__trava">
          <Cadeado />
          <SeloOk />
        </div>

        <p className="chave-reserva__aviso">Senha nova criada</p>

        <div className="chave-reserva__cartao chave-reserva__cartao--antigo">
          <span className="chave-reserva__rotulo">Código de recuperação</span>
          <span className="chave-reserva__codigo">
            {codigoDigitado(CODIGO_ANTIGO, letras)}
            <span className="chave-reserva__cursor" />
          </span>
        </div>

        <div className="chave-reserva__cartao chave-reserva__cartao--novo">
          <span className="chave-reserva__rotulo">Código novo · anote</span>
          <span className="chave-reserva__codigo">{CODIGO_NOVO}</span>
          <span className="chave-reserva__etiqueta">O antigo deixou de valer</span>
        </div>
      </div>

      <ol className="chave-reserva__passos">
        {PASSOS.map((passo) => (
          <li
            key={passo.numero}
            className={passo.numero === passoAtivo ? 'chave-reserva__passo chave-reserva__passo--ativo' : 'chave-reserva__passo'}
          >
            <span className="chave-reserva__numero" aria-hidden="true">{passo.numero}</span>
            {passo.texto}
          </li>
        ))}
      </ol>

      {menosMovimento ? null : (
        <button
          type="button"
          className="chave-reserva__pausar"
          onClick={() => setPausado((atual) => !atual)}
          aria-label={pausado ? 'Continuar a animação' : 'Pausar a animação'}
          aria-pressed={pausado}
        >
          <IconePausa pausado={pausado} />
        </button>
      )}
    </aside>
  )
}
