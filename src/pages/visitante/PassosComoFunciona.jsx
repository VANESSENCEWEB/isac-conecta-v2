import { useEffect, useRef, useState } from 'react'
import './PassosComoFunciona.css'

// Ícones dos passos (traço, na cor do CSS). Escondidos do leitor de tela.
function IconeMensagem() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 9.5h8M8 12.5h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function IconeBrilho() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13 4.5c.6 3.6 2.4 5.4 6 6-3.6.6-5.4 2.4-6 6-.6-3.6-2.4-5.4-6-6 3.6-.6 5.4-2.4 6-6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M5.5 3.5v3M4 5h3M5.5 16.5v3M4 18h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function IconeEscudo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m9 12 2 2 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconeConversa() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19l1.2-3.6A7.5 7.5 0 1 1 9 18.3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9.5 10.5h5M9.5 13h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function IconeCheck() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Os quatro passos, na ordem em que acontecem.
const PASSOS = [
  {
    titulo: 'Cole, importe ou escreva',
    texto: 'Cole a mensagem do grupo, importe a conversa inteira ou escreva do seu jeito, sem se preocupar com o texto.',
    Icone: IconeMensagem,
  },
  {
    titulo: 'A IA monta o anúncio',
    texto: 'Escreve o melhor texto e organiza título, preço, categoria e bairro num card arrumado. E avisa quando algo parece golpe.',
    Icone: IconeBrilho,
  },
  { titulo: 'O ISAC confere', texto: 'A equipe aprova e o anúncio entra na vitrine do bairro.', Icone: IconeEscudo },
  { titulo: 'Os vizinhos te chamam', texto: 'Quem se interessar fala com você direto no WhatsApp.', Icone: IconeConversa },
]

// Descobre qual passo está no meio da tela enquanto a pessoa rola.
// Recebe a lista de referências dos passos.
// Devolve a posição do passo ativo (começa em 0).
function usePassoNoMeio(referencias) {
  const [ativo, setAtivo] = useState(0)

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      return undefined
    }

    // A "faixa" observada é o meio da tela (de 40% a 55% da altura): o passo que passa por ali acende.
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) {
            setAtivo(Number(entrada.target.dataset.posicao))
          }
        }
      },
      { rootMargin: '-40% 0px -45% 0px' },
    )

    for (const elemento of referencias.current) {
      if (elemento) observador.observe(elemento)
    }

    return () => observador.disconnect()
  }, [referencias])

  return ativo
}

// "Como funciona" em passos ligados por uma linha (como um passo a passo de cadastro).
// Conforme a pessoa rola, o passo do meio da tela acende (verde, com sombra);
// os de cima ficam "feitos" (com ✓ e a linha preenchida) e os de baixo ficam mais apagados.
// É uma lista numerada de verdade (<ol>): o leitor de tela lê "1 de 4", "2 de 4"...
// Não recebe propriedades.
// Devolve a lista de passos.
export default function PassosComoFunciona() {
  const referencias = useRef([])
  const ativo = usePassoNoMeio(referencias)

  return (
    <ol className="passos-como">
      {PASSOS.map(({ titulo, texto, Icone }, posicao) => {
        const estado = posicao < ativo ? 'feito' : posicao === ativo ? 'ativo' : 'proximo'

        return (
          <li
            key={titulo}
            ref={(elemento) => {
              referencias.current[posicao] = elemento
            }}
            data-posicao={posicao}
            className={`passos-como__passo passos-como__passo--${estado}`}
            aria-current={estado === 'ativo' ? 'step' : undefined}
          >
            <span className="passos-como__icone" aria-hidden="true">
              {estado === 'feito' ? <IconeCheck /> : <Icone />}
            </span>
            <div className="passos-como__texto">
              <h3>
                <span className="passos-como__numero">{posicao + 1}.</span> {titulo}
              </h3>
              <p>{texto}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
