import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconeSeta } from '../../components/Icones.jsx'
import usePrefereMenosMovimento from '../../components/motion/usePrefereMenosMovimento.js'
import { categorias } from '../../dados/categorias.js'
import './CarrosselCategorias.css'

// De quanto em quanto tempo o carrossel anda sozinho (ms).
const INTERVALO = 2400

// Depois que a pessoa mexe (seta ou dedo), espera este tempo antes de voltar a andar sozinho (ms).
const PAUSA_DEPOIS_DE_MEXER = 8000

// As categorias de verdade (sem "Todos": o botão "Explorar meu bairro" já abre tudo).
const ITENS = categorias.filter((item) => item.id !== 'todos')

// Anda uma categoria para a direita (+1) ou para a esquerda (-1). Nas pontas, dá a volta.
// Recebe a fileira (o <ul> que rola) e a direção.
// Não devolve valor.
function andar(fileira, direcao) {
  const primeiro = fileira.firstElementChild
  const passo = primeiro ? primeiro.getBoundingClientRect().width + 16 : 96
  const noFim = fileira.scrollLeft + fileira.clientWidth >= fileira.scrollWidth - 4
  const noComeco = fileira.scrollLeft <= 4

  if (direcao > 0 && noFim) {
    fileira.scrollTo({ left: 0, behavior: 'smooth' })
  } else if (direcao < 0 && noComeco) {
    fileira.scrollTo({ left: fileira.scrollWidth, behavior: 'smooth' })
  } else {
    fileira.scrollBy({ left: passo * direcao, behavior: 'smooth' })
  }
}

// Categorias da página inicial (celular), como no Figma "Carrossel · Categorias":
// círculos coloridos com o ícone 3D e o nome embaixo; cada um abre a vitrine filtrada.
//   • passa sozinho a cada 2,4 s e dá a volta no fim;
//   • as setas ‹ › ficam nas pontas, fora dos ícones, alinhadas com a margem da página;
//   • quem tocar numa seta ou arrastar com o dedo assume o controle: o carrossel
//     espera 8 s parado e depois volta a andar sozinho;
//   • para enquanto o mouse está em cima, quando um item tem foco (teclado),
//     com a aba escondida ou quando a pessoa pediu menos movimento.
// Não recebe propriedades.
// Devolve a navegação das categorias.
export default function CarrosselCategorias() {
  const fileiraRef = useRef(null)
  const relogioDaPausa = useRef(0)
  const parado = usePrefereMenosMovimento()
  const [emPausa, setEmPausa] = useState(false) // mouse em cima ou foco dentro
  const [mexeu, setMexeu] = useState(false) // a pessoa usou a seta ou o dedo há pouco

  // Marca que a pessoa mexeu e agenda a volta da animação para daqui a 8 s.
  // Não recebe argumentos. Não devolve valor.
  const marcarQueMexeu = useCallback(() => {
    setMexeu(true)
    window.clearTimeout(relogioDaPausa.current)
    relogioDaPausa.current = window.setTimeout(() => setMexeu(false), PAUSA_DEPOIS_DE_MEXER)
  }, [])

  // Limpa o relógio da pausa quando a página sai.
  useEffect(() => () => window.clearTimeout(relogioDaPausa.current), [])

  // O relógio que faz a fileira andar sozinha.
  // As dependências dizem se ele deve rodar.
  useEffect(() => {
    if (parado || emPausa || mexeu) {
      return undefined
    }

    const relogio = window.setInterval(() => {
      if (!document.hidden && fileiraRef.current) {
        andar(fileiraRef.current, 1)
      }
    }, INTERVALO)

    return () => window.clearInterval(relogio)
  }, [parado, emPausa, mexeu])

  // Anda pela seta.
  // Recebe a direção: 1 (próxima) ou -1 (anterior).
  // Não devolve valor.
  function aoTocarSeta(direcao) {
    marcarQueMexeu()
    if (fileiraRef.current) {
      andar(fileiraRef.current, direcao)
    }
  }

  return (
    <nav
      className="carrossel-cat"
      aria-label="Categorias da vitrine"
      onMouseEnter={() => setEmPausa(true)}
      onMouseLeave={() => setEmPausa(false)}
      onFocus={() => setEmPausa(true)}
      onBlur={() => setEmPausa(false)}
    >
      <button type="button" className="carrossel-cat__seta" aria-label="Categorias anteriores" onClick={() => aoTocarSeta(-1)}>
        <IconeSeta direcao="esquerda" />
      </button>

      <div className="carrossel-cat__janela">
        <ul ref={fileiraRef} className="carrossel-cat__fileira" onTouchStart={marcarQueMexeu}>
          {ITENS.map((item) => (
            <li key={item.id}>
              <Link className="carrossel-cat__item" to={`/vitrine?categoria=${item.id}`}>
                <span className={`carrossel-cat__circulo carrossel-cat__circulo--${item.circulo}`} aria-hidden="true">
                  <img src={item.icone} alt="" width="34" height="34" loading="lazy" decoding="async" />
                </span>
                {item.nome}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <button type="button" className="carrossel-cat__seta" aria-label="Próximas categorias" onClick={() => aoTocarSeta(1)}>
        <IconeSeta direcao="direita" />
      </button>
    </nav>
  )
}
