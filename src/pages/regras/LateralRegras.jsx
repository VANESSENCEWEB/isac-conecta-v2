import { Link } from 'react-router-dom'
import { linksDeContato } from '../../dados/contatosIsac.js'

// Índice "Nesta página": um link para cada seção do documento.
// O item da seção que está sendo lida fica verde (aria-current="location").
// Recebe as seções e o id da seção ativa. Devolve a <nav>.
function IndiceDaPagina({ secoes, ativa }) {
  return (
    <nav className="regras__indice" aria-label="Nesta página">
      <p className="regras__indice-titulo">Nesta página</p>
      <ol>
        {secoes.map((secao) => (
          <li key={secao.id}>
            <a
              href={`#${secao.id}`}
              className={secao.id === ativa ? 'regras__indice-link regras__indice-link--ativo' : 'regras__indice-link'}
              aria-current={secao.id === ativa ? 'location' : undefined}
            >
              {secao.titulo}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

// Cartão verde "Ficou com dúvida?".
// Mostra os contatos oficiais do ISAC que já estiverem preenchidos em
// src/dados/contatosIsac.js. Enquanto não houver nenhum, leva às Perguntas
// frequentes (assim ninguém clica num link quebrado).
// Não recebe nada. Devolve o cartão.
function CartaoDuvida() {
  const contatos = linksDeContato()

  return (
    <section className="regras__duvida" aria-labelledby="regras-duvida-titulo">
      <h2 id="regras-duvida-titulo">Ficou com dúvida?</h2>
      <p>A equipe do ISAC responde dúvidas, pedidos de remoção e denúncias.</p>
      {contatos.length > 0 ? (
        <ul>
          {contatos.map((contato) => (
            <li key={contato.id}>
              <a href={contato.href} target="_blank" rel="noopener noreferrer">
                {contato.rotulo} <span aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <Link to="/#perguntas">
          Ver perguntas frequentes <span aria-hidden="true">→</span>
        </Link>
      )}
    </section>
  )
}

// Coluna da esquerda no computador: índice e cartão de dúvida.
// No celular o índice some (o texto já vem em seguida) e o cartão vai para o fim.
// Recebe as seções e a seção ativa. Devolve a <aside>.
export default function LateralRegras({ secoes, ativa }) {
  return (
    <aside className="regras__lateral">
      <IndiceDaPagina secoes={secoes} ativa={ativa} />
      <CartaoDuvida />
    </aside>
  )
}
