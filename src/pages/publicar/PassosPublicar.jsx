import { IconeVoltar } from '../../components/Icones.jsx'

const ORDEM = ['entrada', 'processando', 'revisao', 'confirmacao']

// Barras do progresso: Entrada, Processando, Revisão e Confirmação.
// Recebe o passo atual, o título curto e, se houver, a função de voltar.
// Devolve o título, "Passo N de 4" e as quatro barras.
export default function PassosPublicar({ atual, titulo, onVoltar }) {
  const indice = Math.max(0, ORDEM.indexOf(atual))

  return (
    <div className="publicar__passos">
      <div className="publicar__passo-topo">
        {onVoltar ? (
          <button type="button" className="publicar__voltar" onClick={onVoltar} aria-label="Voltar">
            <IconeVoltar />
          </button>
        ) : (
          <span className="publicar__voltar publicar__voltar--vazio" aria-hidden="true" />
        )}
        <p className="publicar__passo-titulo">{titulo}</p>
        <p className="publicar__passo-numero">Passo {indice + 1} de 4</p>
      </div>
      <div className="publicar__barras" aria-hidden="true">
        {ORDEM.map((passo, posicao) => (
          <span
            key={passo}
            className={posicao <= indice ? 'publicar__barra publicar__barra--feita' : 'publicar__barra'}
          />
        ))}
      </div>
    </div>
  )
}
