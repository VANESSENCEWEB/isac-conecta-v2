import './ChipFiltro.css'

// Chip de um filtro que já está ligado, com o X para tirar.
// Recebe o texto do filtro e a função que remove esse filtro.
// Devolve a pílula e o botão de remover.
export default function ChipFiltro({ children, onRemover }) {
  return (
    <span className="chip-filtro">
      <span className="chip-filtro__texto">{children}</span>
      <button
        className="chip-filtro__remover"
        type="button"
        aria-label={`Remover filtro ${children}`}
        onClick={onRemover}
      >
        <span className="chip-filtro__x" aria-hidden="true">
          <svg viewBox="0 0 12 12">
            <path
              d="M2 2l8 8M10 2L2 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </button>
    </span>
  )
}
