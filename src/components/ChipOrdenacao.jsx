import './ChipOrdenacao.css'

// Chip para escolher a ordem da lista (Recentes, Mais perto, Menor preço).
// Recebe o texto, se esta opção está ativa e o que fazer no clique.
// Devolve um botão em formato de pílula.
export default function ChipOrdenacao({ children, ativo = false, onClick }) {
  return (
    <button
      className={ativo ? 'chip-ordenacao chip-ordenacao--ativo' : 'chip-ordenacao'}
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
