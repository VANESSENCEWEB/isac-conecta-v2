import { useState } from 'react'
import { Link } from 'react-router-dom'

// Aviso fixo: a responsabilidade pelo anúncio é de quem publica, não do ISAC.
// Não recebe argumentos.
// Devolve a caixa branca com o texto.
export function AvisoResponsabilidade() {
  return (
    <aside className="publicar__responsabilidade">
      <span className="publicar__responsabilidade-icone" aria-hidden="true">
        <svg viewBox="0 0 18 18">
          <path
            d="M9 2.2 14.5 4v4.4c0 2.8-2 4.8-5.5 6.4C5.5 13.2 3.5 11.2 3.5 8.4V4L9 2.2Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <p>
        A responsabilidade pelo anúncio é de quem publica, não do ISAC. O ISAC só disponibiliza o espaço.
        Quem anuncia responde pela veracidade, pela existência do produto ou serviço e pela legalidade da oferta.
      </p>
    </aside>
  )
}

// Lista do que não pode ser anunciado. Começa fechada, como no desenho.
// Não recebe argumentos.
// Devolve o quadro vermelho, que abre e fecha.
export function AvisoProibido() {
  const [aberto, setAberto] = useState(true)

  return (
    <section className="publicar__proibido">
      <button
        type="button"
        className="publicar__proibido-topo"
        aria-expanded={aberto}
        onClick={() => setAberto((atual) => !atual)}
      >
        <span className="publicar__proibido-icone" aria-hidden="true">
          <svg viewBox="0 0 18 18">
            <circle cx="9" cy="9" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M6.2 6.2 11.8 11.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </span>
        <span>O que é proibido anunciar</span>
        <span className={aberto ? 'publicar__seta publicar__seta--aberta' : 'publicar__seta'} aria-hidden="true" />
      </button>
      {aberto ? (
        <p>
          Drogas, armas, remédios com receita, produtos roubados ou falsificados, dados e documentos de outras
          pessoas, conteúdo adulto, apostas e golpes, vagas falsas e qualquer conteúdo que discrimine. Lista
          completa nos <Link to="/termos">Termos de uso</Link>.
        </p>
      ) : null}
    </section>
  )
}
