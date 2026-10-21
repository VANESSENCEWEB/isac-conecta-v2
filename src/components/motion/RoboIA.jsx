import { useEffect, useId, useRef } from 'react'
import usePrefereMenosMovimento from './usePrefereMenosMovimento.js'
import './RoboIA.css'

// =============================================================================
// ROBÔ COM BROTO (o "Núcleo de IA" do Figma)
// Desenho copiado do Figma (página "✨ Motion IA · proposta", componente
// "Núcleo de IA"), com as mesmas medidas. As cores ficam no RoboIA.css, como
// variáveis (--robo-...), e cada parte tem uma classe para o CSS animar:
// núcleo, olhos, broto, visor e órbita.
//
// Estados:
//   lendo  → o visor "lê" (linha que sobe e desce), o ponto coral gira na órbita
//   pronto → olhos felizes, broto maior e o selo verde de concluído
//
// As animações usam só transform e opacity (leves para o celular) e param
// quando o aparelho pede "reduzir movimento".
// =============================================================================

// O caminho da órbita inclinada. O ponto coral percorre exatamente este traço.
const CAMINHO_ORBITA =
  'M187.388 24.2283C212.008 18.0898 234.957 15.2489 252.15 15.6098C260.75 15.7903 267.881 16.7716 273.053 18.5242C278.251 20.2855 281.327 22.7732 282.097 25.8647C282.868 28.9562 281.32 32.5968 277.558 36.5922C273.814 40.5678 267.978 44.7819 260.47 48.9789C245.458 57.3691 223.863 65.6343 199.242 71.7728C174.622 77.9113 151.674 80.7522 134.481 80.3914C125.881 80.2109 118.75 79.2296 113.578 77.477C108.38 75.7156 105.304 73.2279 104.533 70.1364C103.762 67.045 105.31 63.4044 109.073 59.409C112.817 55.4333 118.652 51.2192 126.161 47.0223C141.172 38.6321 162.768 30.3668 187.388 24.2283Z'

// Faz o robô dar um "pulinho" (usado quando um card novo nasce).
// Recebe o elemento do robô e se deve ficar parado (reduzir movimento).
// Não devolve valor. Usa a Web Animations API: não reinicia as outras animações.
function darPulinho(elemento, parado) {
  if (!elemento || parado || !elemento.animate) {
    return
  }

  elemento.animate(
    [
      { transform: 'translateY(0)' },
      { transform: 'translateY(-4px)', offset: 0.4 },
      { transform: 'translateY(0)' },
    ],
    { duration: 320, easing: 'cubic-bezier(.3, 1.5, .6, 1)' },
  )
}

// Os olhos: retângulos quando lendo, arcos felizes quando pronto.
// Recebe o estado.
// Devolve os dois olhos.
function Olhos({ estado }) {
  if (estado === 'pronto') {
    return (
      <g className="robo__olhos robo__olhos--felizes">
        <path className="robo__traco-olho" d="M179 70 Q182 66 185 70" />
        <path className="robo__traco-olho" d="M197 70 Q200 66 203 70" />
      </g>
    )
  }

  return (
    <g className="robo__olhos">
      <rect className="robo__olho" x="180" y="65" width="4" height="6" rx="2" />
      <rect className="robo__olho" x="198" y="65" width="4" height="6" rx="2" />
    </g>
  )
}

// O broto de duas folhas (natureza + instituto), que balança devagar.
// Não recebe propriedades.
// Devolve o grupo do broto.
function Broto() {
  return (
    <g className="robo__broto">
      <path className="robo__caule" d="M191 54C191 47 192 41 196 37" />
      <path className="robo__folha" d="M191 47C181 48 175 43 175 35C184 34 192 39 191 47Z" />
      <path className="robo__folha" d="M192 42C191 33 198 29 207 29C207 38 201 44 192 42Z" />
      <path className="robo__nervura" d="M179 38C183 39 187 42 191 47" />
      <path className="robo__nervura" d="M193 41C197 38 201 34 204 32" />
    </g>
  )
}

// O robô inteiro: núcleo verde, órbitas, cabeça, visor, olhos e broto.
// Recebe:
//   estado → 'lendo' (padrão) ou 'pronto'
//   pulos  → número que sobe a cada card novo; cada mudança dá um pulinho
// Devolve o desenho, com descrição para leitores de tela.
export default function RoboIA({ estado = 'lendo', pulos = 0 }) {
  const parado = usePrefereMenosMovimento()
  const refRobo = useRef(null)
  const id = useId().replace(/:/g, '') // ids únicos: pode haver mais de um robô na tela
  const lendo = estado !== 'pronto'

  // Cada vez que "pulos" muda, o robô pula. Na primeira vez (0) não pula.
  useEffect(() => {
    if (pulos > 0) {
      darPulinho(refRobo.current, parado)
    }
  }, [pulos, parado])

  return (
    <svg
      className={`robo robo--${lendo ? 'lendo' : 'pronto'}`}
      viewBox="86 8 210 112"
      role="img"
      aria-label={lendo ? 'Assistente de IA lendo a conversa' : 'Assistente de IA: análise concluída'}
    >
      {/* Degradês: as cores de cada "stop" vêm do CSS (stop-color) */}
      <defs>
        <radialGradient id={`luz-difusa-${id}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(191 64) scale(112 56)">
          <stop className="robo__stop-luz-difusa" />
          <stop className="robo__stop-transparente-pagina" offset="1" />
        </radialGradient>
        <linearGradient id={`nucleo-${id}`} x1="163.7" y1="24" x2="163.7" y2="102" gradientUnits="userSpaceOnUse">
          <stop className="robo__stop-nucleo-claro" />
          <stop className="robo__stop-nucleo-meio" offset="0.45" />
          <stop className="robo__stop-nucleo-escuro" offset="1" />
        </linearGradient>
        <radialGradient id={`luz-${id}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(188.5 49) scale(24.5 24)">
          <stop className="robo__stop-brilho" />
          <stop className="robo__stop-brilho-fim" offset="1" />
        </radialGradient>
        <linearGradient id={`leitura-${id}`} x1="176" y1="65" x2="206" y2="65" gradientUnits="userSpaceOnUse">
          <stop className="robo__stop-leitura-fim" />
          <stop className="robo__stop-leitura" offset="0.5" />
          <stop className="robo__stop-leitura-fim" offset="1" />
        </linearGradient>
      </defs>

      {/* Fundo: brilho, órbitas e os pontos */}
      <ellipse cx="191" cy="64" rx="112" ry="56" fill={`url(#luz-difusa-${id})`} />
      <path className="robo__orbita robo__orbita--inclinada" d={CAMINHO_ORBITA} />
      <path className="robo__orbita robo__orbita--clara" d="M191 16.5C221.707 16.5 246.5 38.7137 246.5 66C246.5 93.2863 221.707 115.5 191 115.5C160.293 115.5 135.5 93.2863 135.5 66C135.5 38.7137 160.293 16.5 191 16.5Z" />
      <path className="robo__orbita" d="M96 52.3051C98.043 114.339 273.742 120.542 286 43" />
      <circle className="robo__ponto-fixo" cx="113.5" cy="83.5" r="3.5" />

      {/* O ponto da órbita: coral lendo, verde pronto. Gira só se o movimento estiver liberado. */}
      <circle
        className="robo__ponto"
        r="3.5"
        cx={parado || !lendo ? 270.5 : 0}
        cy={parado || !lendo ? 51.5 : 0}
      >
        {!parado && lendo ? <animateMotion dur="6s" repeatCount="indefinite" path={CAMINHO_ORBITA} /> : null}
      </circle>

      {/* O robô (o pulinho mexe neste grupo inteiro) */}
      <g ref={refRobo} className="robo__corpo">
        <circle className="robo__nucleo" cx="191" cy="63" r="39" fill={`url(#nucleo-${id})`} />
        <ellipse cx="188.5" cy="53" rx="24.5" ry="20" fill={`url(#luz-${id})`} />
        <circle className="robo__reflexo" cx="204" cy="39" r="2" />

        <rect className="robo__creme" x="186" y="83" width="10" height="7" rx="3" />
        <rect className="robo__creme" x="180" y="88" width="22" height="6" rx="3" />
        <rect className="robo__creme" x="162" y="65" width="7" height="12" rx="3" />
        <rect className="robo__creme" x="213" y="65" width="7" height="12" rx="3" />
        <rect className="robo__creme robo__cabeca" x="167.5" y="53.5" width="47" height="32" rx="10.5" />
        <rect className="robo__visor" x="172" y="60" width="38" height="19" rx="7" />

        {/* A linha que "lê" o visor: só no estado lendo */}
        {lendo ? <rect className="robo__leitura" x="176" y="62" width="30" height="2" rx="1" fill={`url(#leitura-${id})`} /> : null}

        <Olhos estado={estado} />
        <path className="robo__sorriso" d="M188 74C190 75.3333 192 75.3333 194 74" />
        <Broto />
      </g>

      {/* Selo verde de concluído (aparece com um "pop") */}
      {!lendo ? (
        <g className="robo__selo">
          <circle className="robo__selo-fundo" cx="222" cy="30" r="11" />
          <path className="robo__selo-check" d="M217 30.5l3.5 3.5L227 27" />
        </g>
      ) : null}
    </svg>
  )
}
