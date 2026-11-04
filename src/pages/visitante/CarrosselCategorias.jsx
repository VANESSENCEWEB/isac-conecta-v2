import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import usePrefereMenosMovimento from '../../components/motion/usePrefereMenosMovimento.js'
import { categorias } from '../../dados/categorias.js'
import './CarrosselCategorias.css'

// De quanto em quanto tempo o carrossel anda sozinho (ms).
const INTERVALO = 2400

// As categorias de verdade (sem "Todos": o botão "Explorar meu bairro" já abre tudo).
const ITENS = categorias.filter((item) => item.id !== 'todos')

// Anda uma categoria para a direita; no fim, volta para o começo.
// Recebe a fileira (o <ul> que rola).
// Não devolve valor.
function andarUmPasso(fileira) {
  const primeiro = fileira.firstElementChild
  const passo = primeiro ? primeiro.getBoundingClientRect().width + 16 : 96
  const chegouNoFim = fileira.scrollLeft + fileira.clientWidth >= fileira.scrollWidth - 4

  if (chegouNoFim) {
    fileira.scrollTo({ left: 0, behavior: 'smooth' })
  } else {
    fileira.scrollBy({ left: passo, behavior: 'smooth' })
  }
}

// Categorias da página inicial (celular), como no Figma "Carrossel · Categorias":
// círculos coloridos com o ícone 3D e o nome embaixo; cada um abre a vitrine filtrada.
// A fileira passa sozinha a cada 2,4 s e volta ao começo no fim.
// Para de andar:
//   • enquanto o mouse está em cima ou um item tem foco (teclado);
//   • de vez, quando a pessoa mexe com o dedo (ela assumiu o controle);
//   • quando a aba está escondida ou a pessoa pediu menos movimento.
// Não recebe propriedades.
// Devolve a navegação das categorias.
export default function CarrosselCategorias() {
  const fileiraRef = useRef(null)
  const parado = usePrefereMenosMovimento()
  const [emPausa, setEmPausa] = useState(false) // mouse em cima ou foco dentro
  const [mexeu, setMexeu] = useState(false) // a pessoa rolou com o dedo

  // O relógio que faz a fileira andar.
  // As dependências dizem se ele deve rodar.
  useEffect(() => {
    if (parado || emPausa || mexeu) {
      return undefined
    }

    const relogio = window.setInterval(() => {
      if (!document.hidden && fileiraRef.current) {
        andarUmPasso(fileiraRef.current)
      }
    }, INTERVALO)

    return () => window.clearInterval(relogio)
  }, [parado, emPausa, mexeu])

  return (
    <nav
      className="carrossel-cat"
      aria-label="Categorias da vitrine"
      onMouseEnter={() => setEmPausa(true)}
      onMouseLeave={() => setEmPausa(false)}
      onFocus={() => setEmPausa(true)}
      onBlur={() => setEmPausa(false)}
      onTouchStart={() => setMexeu(true)}
    >
      <ul ref={fileiraRef} className="carrossel-cat__fileira">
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
    </nav>
  )
}
