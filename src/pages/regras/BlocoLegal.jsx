import { dividirNegrito, textoSemMarcas } from '../../utils/textoComNegrito.js'

// Escreve um texto com os trechos **marcados** em negrito.
// Recebe o texto. Devolve os pedaços, com <strong> onde precisa.
// O React escapa tudo sozinho: nenhum HTML de fora entra na página.
export function TextoComNegrito({ texto }) {
  return dividirNegrito(texto).map((pedaco, posicao) =>
    pedaco.negrito ? <strong key={posicao}>{pedaco.texto}</strong> : <span key={posicao}>{pedaco.texto}</span>,
  )
}

// Lista com bolinhas coloridas.
// Recebe os itens (textos). Devolve a <ul>.
function ListaLegal({ itens }) {
  return (
    <ul className="regras__lista">
      {itens.map((item) => (
        <li key={textoSemMarcas(item)}>
          <TextoComNegrito texto={item} />
        </li>
      ))}
    </ul>
  )
}

// Tabela de verdade (<table>), boa para leitor de tela.
// No celular cada linha vira um cartão, com o nome da coluna antes de cada valor
// (o nome vem do atributo data-coluna, lido pelo CSS).
// Recebe as colunas e as linhas. Devolve a tabela.
function TabelaLegal({ colunas, linhas }) {
  return (
    <div className="regras__tabela-caixa">
      <table className="regras__tabela">
        <thead>
          <tr>
            {colunas.map((coluna) => (
              <th key={coluna} scope="col">
                {coluna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha) => (
            <tr key={linha[0]}>
              {linha.map((valor, posicao) =>
                posicao === 0 ? (
                  <th key={colunas[posicao]} scope="row" data-coluna={colunas[posicao]}>
                    {valor}
                  </th>
                ) : (
                  <td key={colunas[posicao]} data-coluna={colunas[posicao]}>
                    {valor}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Quadro amarelo de atenção, com ícone de alerta.
// É role="note" (uma observação do texto), e não "alert", porque não é um aviso
// que aparece de repente: ele faz parte do documento.
// Recebe o título e um texto OU uma lista de itens. Devolve o quadro.
function QuadroAtencao({ titulo, texto, itens }) {
  return (
    <aside className="regras__atencao" role="note" aria-label={titulo}>
      <p className="regras__atencao-titulo">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3 2 21h20L12 3Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 10v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="18" r="1.2" fill="currentColor" />
        </svg>
        {titulo}
      </p>
      {texto ? (
        <p>
          <TextoComNegrito texto={texto} />
        </p>
      ) : null}
      {itens ? <ListaLegal itens={itens} /> : null}
    </aside>
  )
}

// Cartões com os planos de destaque (nome, preço e período).
// Recebe a lista de planos. Devolve os cartões lado a lado.
function PlanosLegais({ planos }) {
  return (
    <ul className="regras__planos">
      {planos.map((plano) => (
        <li key={plano.nome} className="regras__plano">
          <span className="regras__plano-nome">{plano.nome}</span>
          <span className="regras__plano-preco">{plano.preco}</span>
          <span className="regras__plano-periodo">{plano.periodo}</span>
        </li>
      ))}
    </ul>
  )
}

// Escolhe como desenhar cada bloco de uma seção.
// Recebe o bloco ({ tipo, ... }), como está em src/dados/textosLegais.js.
// Devolve o pedaço da página (ou nada, se o tipo for desconhecido).
export default function BlocoLegal({ bloco }) {
  switch (bloco.tipo) {
    case 'paragrafo':
      return (
        <p>
          <TextoComNegrito texto={bloco.texto} />
        </p>
      )
    case 'lista':
      return <ListaLegal itens={bloco.itens} />
    case 'tabela':
      return <TabelaLegal colunas={bloco.colunas} linhas={bloco.linhas} />
    case 'atencao':
      return <QuadroAtencao titulo={bloco.titulo} texto={bloco.texto} itens={bloco.itens} />
    case 'planos':
      return <PlanosLegais planos={bloco.planos} />
    default:
      return null
  }
}
