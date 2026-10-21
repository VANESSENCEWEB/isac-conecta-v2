import { useEffect, useRef, useState } from 'react'
import CardDestaque from './CardDestaque.jsx'
import './CarrosselDestaque.css'

const INTERVALO_MS = 4500
const ARRASTO_MINIMO = 48

// Carrossel dos anúncios em destaque.
// Passa sozinho, pausa quando o mouse ou o foco está em cima e aceita um arrasto.
// Recebe a lista, a função que diz se o anúncio está salvo e a do coração.
// Devolve a faixa animada e as bolinhas.
export default function CarrosselDestaque({ anuncios, estaFavorito, onFavoritar }) {
  const janelaRef = useRef(null)
  const passoRef = useRef(0)
  const pausadoRef = useRef(false)
  const arrastoRef = useRef(null)
  const ignorarCliqueRef = useRef(false)
  const [indice, setIndice] = useState(0)
  const [passo, setPasso] = useState(0)
  const [deslocamento, setDeslocamento] = useState(0)
  const [semAnimacao, setSemAnimacao] = useState(false)
  const quantidade = anuncios.length
  const faixa = quantidade > 1 ? [...anuncios, ...anuncios] : anuncios
  const indiceVisivel = quantidade > 0 ? indice % quantidade : 0

  // Mede a largura de um card mais o vão, para o slide andar um card por vez.
  // Roda de novo quando a janela muda de tamanho.
  useEffect(() => {
    const janela = janelaRef.current

    if (!janela) {
      return undefined
    }

    const trilho = janela.querySelector('.carrossel-destaque__trilho')

    function medir() {
      const card = trilho?.querySelector('.card-destaque')

      if (!card || !trilho) {
        return
      }

      const estilo = window.getComputedStyle(trilho)
      const espaco = Number.parseFloat(estilo.columnGap || estilo.gap) || 0
      const largura = card.getBoundingClientRect().width + espaco
      passoRef.current = largura
      setPasso(largura)
    }

    const quadro = window.requestAnimationFrame(medir)
    const observador = new ResizeObserver(() => {
      window.requestAnimationFrame(medir)
    })

    observador.observe(janela)

    return () => {
      window.cancelAnimationFrame(quadro)
      observador.disconnect()
    }
  }, [quantidade])

  // Avança um card a cada poucos segundos, se ninguém estiver interagindo.
  useEffect(() => {
    if (quantidade < 2) {
      return undefined
    }

    const relogio = window.setInterval(() => {
      if (pausadoRef.current || arrastoRef.current) {
        return
      }

      if (document.hidden) {
        return
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return
      }

      if (passoRef.current <= 0) {
        return
      }

      setIndice((atual) => atual + 1)
    }, INTERVALO_MS)

    return () => window.clearInterval(relogio)
  }, [quantidade])

  // Quando a cópia do primeiro card entra, volta ao início sem animar.
  // Assim o loop não dá um pulo para trás.
  function aoTerminarTransicao(evento) {
    if (evento.target !== evento.currentTarget || evento.propertyName !== 'transform') {
      return
    }

    if (indice < quantidade) {
      return
    }

    setSemAnimacao(true)
    setIndice(indice % quantidade)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setSemAnimacao(false))
    })
  }

  // Marca a pausa do mouse e do teclado.
  // Recebe true para segurar o slide e false para soltar.
  // Não devolve valor.
  function definirPausa(valor) {
    pausadoRef.current = valor
  }

  // Leva a faixa até a bolinha escolhida.
  // Recebe o índice de 0 até a quantidade menos um.
  // Não devolve valor.
  function irPara(destino) {
    if (indice >= quantidade) {
      setSemAnimacao(true)
      setIndice(destino)
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setSemAnimacao(false))
      })
      return
    }

    setIndice(destino)
  }

  // Começa a medir o arrasto do dedo ou do mouse.
  // Recebe o evento do ponteiro.
  // Não devolve valor.
  function aoSegurar(evento) {
    if (evento.pointerType === 'mouse' && evento.button !== 0) {
      return
    }

    if (evento.target.closest('button')) {
      return
    }

    arrastoRef.current = {
      x: evento.clientX,
      delta: 0,
      andou: false,
      id: evento.pointerId,
    }
  }

  // Acompanha o dedo enquanto ele se move.
  // Recebe o evento do ponteiro.
  // Não devolve valor.
  function aoArrastar(evento) {
    const arrasto = arrastoRef.current

    if (!arrasto) {
      return
    }

    const delta = evento.clientX - arrasto.x
    arrasto.delta = delta

    if (!arrasto.andou && Math.abs(delta) > 8) {
      arrasto.andou = true
      setSemAnimacao(true)
      evento.currentTarget.setPointerCapture?.(arrasto.id)
    }

    if (arrasto.andou) {
      setDeslocamento(delta)
    }
  }

  // Solta o arrasto e passa o card se o movimento foi claro.
  // Recebe o evento do ponteiro.
  // Não devolve valor.
  function aoSoltar() {
    const arrasto = arrastoRef.current

    if (!arrasto) {
      return
    }

    const delta = arrasto.delta
    arrastoRef.current = null
    ignorarCliqueRef.current = arrasto.andou
    setSemAnimacao(false)
    setDeslocamento(0)

    if (delta <= -ARRASTO_MINIMO) {
      setIndice((atual) => atual + 1)
      return
    }

    if (delta >= ARRASTO_MINIMO && indice > 0) {
      setIndice((atual) => atual - 1)
    }
  }

  // Evita abrir o anúncio quando a pessoa só quis arrastar a faixa.
  // Recebe o clique.
  // Não devolve valor.
  function aoClicarFaixa(evento) {
    if (!ignorarCliqueRef.current) {
      return
    }

    evento.preventDefault()
    evento.stopPropagation()
    ignorarCliqueRef.current = false
  }

  const posicao = passo > 0 ? indice * passo - deslocamento : 0
  const classeTrilho = semAnimacao
    ? 'carrossel-destaque__trilho carrossel-destaque__trilho--sem-animacao'
    : 'carrossel-destaque__trilho'

  return (
    <div
      className="carrossel-destaque"
      onMouseEnter={() => definirPausa(true)}
      onMouseLeave={() => definirPausa(false)}
      onFocus={() => definirPausa(true)}
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) {
          definirPausa(false)
        }
      }}
    >
      <div
        className="carrossel-destaque__janela"
        ref={janelaRef}
        onPointerDown={aoSegurar}
        onPointerMove={aoArrastar}
        onPointerUp={aoSoltar}
        onPointerCancel={aoSoltar}
        onPointerLeave={() => {
          if (!arrastoRef.current?.andou) {
            arrastoRef.current = null
          }
        }}
        onClickCapture={aoClicarFaixa}
      >
        <div
          className={classeTrilho}
          style={{ transform: `translate3d(${-posicao}px, 0, 0)` }}
          onTransitionEnd={aoTerminarTransicao}
        >
          {faixa.map((anuncio, posicaoNaFaixa) => (
            <CardDestaque
              key={`${anuncio.id}-${posicaoNaFaixa}`}
              anuncio={anuncio}
              favorito={estaFavorito(anuncio.id)}
              onFavoritar={onFavoritar}
              oculto={posicaoNaFaixa >= quantidade}
            />
          ))}
        </div>
      </div>
      {quantidade > 1 ? (
        <div className="carrossel-destaque__pontos" role="tablist" aria-label="Escolher destaque">
          {anuncios.map((anuncio, posicaoNaLista) => (
            <button
              key={anuncio.id}
              type="button"
              role="tab"
              aria-selected={posicaoNaLista === indiceVisivel}
              aria-label={`Mostrar destaque ${posicaoNaLista + 1}: ${anuncio.titulo}`}
              className={
                posicaoNaLista === indiceVisivel
                  ? 'carrossel-destaque__ponto carrossel-destaque__ponto--ativo'
                  : 'carrossel-destaque__ponto'
              }
              onClick={() => irPara(posicaoNaLista)}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
