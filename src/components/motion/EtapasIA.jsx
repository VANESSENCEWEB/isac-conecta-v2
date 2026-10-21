import { ETAPAS } from './roteiro.js'

// As 4 barrinhas: Ler · Separar · Extrair · Checar.
// Recebe:
//   ativa      → índice da etapa em andamento (0 a 3)
//   progresso  → quanto da etapa ativa já foi (0 a 1). null = "trabalhando" (barra pulsando)
//   concluida  → true quando tudo terminou (as 4 ficam verdes)
// Devolve a lista ordenada de etapas. A etapa atual tem aria-current="step".
export default function EtapasIA({ ativa = 0, progresso = null, concluida = false }) {
  return (
    <ol className="etapas-ia" aria-label="Etapas da análise">
      {ETAPAS.map((nome, indice) => {
        const feita = concluida || indice < ativa
        const atual = !concluida && indice === ativa
        const largura = feita ? 1 : atual && progresso !== null ? progresso : 0

        let classe = 'etapas-ia__item'
        if (feita) classe += ' etapas-ia__item--feita'
        if (atual) classe += ' etapas-ia__item--atual'
        if (atual && progresso === null) classe += ' etapas-ia__item--trabalhando'

        return (
          <li key={nome} className={classe} aria-current={atual ? 'step' : undefined}>
            <span className="etapas-ia__barra" aria-hidden="true">
              {/* A barra cresce com scaleX (transform), não com width: mais leve */}
              <span className="etapas-ia__preenchimento" style={{ transform: `scaleX(${largura})` }} />
            </span>
            <span className="etapas-ia__nome">{nome}</span>
          </li>
        )
      })}
    </ol>
  )
}
