import { useEffect, useState } from 'react'
import { prefereMenosMovimento } from '../../utils/topoDoInicio.js'

// =============================================================================
// FALA DA IA
// Um balão com a fala da IA, digitada letra por letra como se ela estivesse escrevendo agora.
// Quem pediu "menos animação" (ou usa leitor de tela) recebe o texto inteiro, parado.
// Recebe o texto da fala.
// Devolve o balão.
// =============================================================================

// Tempo entre uma letra e outra (milissegundos).
const TEMPO_POR_LETRA = 22

export default function FalaDaIA({ texto }) {
  const [parado] = useState(prefereMenosMovimento) // "reduzir movimento" ligado: mostra tudo de uma vez
  const [quantas, setQuantas] = useState(parado ? texto.length : 0)
  const terminou = quantas >= texto.length

  // Escreve uma letra a mais a cada tick, até acabar. Limpa o relógio se a tela sair.
  useEffect(() => {
    if (terminou) {
      return undefined
    }

    const relogio = window.setTimeout(() => setQuantas((atual) => atual + 1), TEMPO_POR_LETRA)
    return () => window.clearTimeout(relogio)
  }, [quantas, terminou])

  return (
    <div className="fala-ia">
      <span className="fala-ia__selo" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 3.5l1.9 4.9 4.9 1.9-4.9 1.9L12 17.1l-1.9-4.9L5.2 10.3l4.9-1.9L12 3.5Z" />
          <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
        </svg>
      </span>

      <div className="fala-ia__corpo">
        <p className="fala-ia__nome">IA do ISAC</p>
        {/* O leitor de tela lê a frase inteira uma vez; a digitação é só visual. */}
        <p className="fala-ia__texto">
          <span className="fala-ia__leitor">{texto}</span>
          <span className="fala-ia__reserva" aria-hidden="true">{texto}</span>
          <span className="fala-ia__digitado" aria-hidden="true">
            {texto.slice(0, quantas)}
            {terminou ? null : <span className="fala-ia__cursor" />}
          </span>
        </p>
      </div>
    </div>
  )
}
