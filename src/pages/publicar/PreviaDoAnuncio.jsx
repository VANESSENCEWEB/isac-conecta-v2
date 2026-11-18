import { buscarCategoria } from '../../dados/categorias.js'
import { IconePino } from '../../components/Icones.jsx'
import { mascararWhatsapp, textoDoPreco } from '../../utils/rascunhoAnuncio.js'
import '../../components/CardAnuncio.css'

// =============================================================================
// PRÉVIA DO ANÚNCIO
// Mostra o anúncio do jeito que ele vai aparecer na vitrine (mesmo card da lista "Perto de você"),
// com a primeira foto, a categoria, o preço e o bairro, mais os detalhes que a equipe vai conferir.
// Só mostra. Não é clicável: o anúncio ainda não existe, está esperando a moderação.
// Recebe o rascunho (o card da revisão, já com as fotos escolhidas).
// Devolve o cartão da prévia.
// =============================================================================

// Quantas miniaturas das outras fotos aparecem embaixo do card.
const MAXIMO_DE_MINIATURAS = 4

export default function PreviaDoAnuncio({ rascunho }) {
  const categoria = buscarCategoria(rascunho.categoria)
  const fotos = rascunho.fotos || []
  const principal = fotos[0]
  const outras = fotos.slice(1)
  const contato = mascararWhatsapp(rascunho.whatsapp)

  return (
    <article className="previa-anuncio">
      <p className="previa-anuncio__etiqueta">
        <span className="previa-anuncio__ponto" aria-hidden="true" />
        Em análise · ainda não aparece na vitrine
      </p>

      {/* O mesmo card da vitrine, sem link e sem coração */}
      <div className="card-anuncio previa-anuncio__card">
        <div className="card-anuncio__link previa-anuncio__link">
          {principal ? (
            <img className="card-anuncio__foto" src={principal.url} alt="Foto principal do anúncio" />
          ) : (
            <span className={`card-anuncio__foto card-anuncio__foto--${categoria.circulo}`} aria-hidden="true">
              <img src={categoria.icone} alt="" width="48" height="48" />
            </span>
          )}
          <span className="card-anuncio__info">
            <span className="card-anuncio__topo">
              <span className={`card-anuncio__selo card-anuncio__selo--${categoria.circulo}`}>{categoria.selo}</span>
            </span>
            <span className="card-anuncio__titulo">{rascunho.titulo}</span>
            <span className="card-anuncio__preco">{textoDoPreco(rascunho.precoTexto, rascunho.tipoPreco)}</span>
            <span className="card-anuncio__local">
              <IconePino />
              <span>{[rascunho.bairro, 'agora'].filter(Boolean).join(' · ')}</span>
            </span>
          </span>
        </div>
      </div>

      {outras.length > 0 ? (
        <ul className="previa-anuncio__miniaturas" aria-label="Outras fotos do anúncio">
          {outras.slice(0, MAXIMO_DE_MINIATURAS).map((foto, posicao) => (
            <li key={foto.chave}>
              <img src={foto.url} alt={`Foto ${posicao + 2} do anúncio`} />
            </li>
          ))}
          {outras.length > MAXIMO_DE_MINIATURAS ? (
            <li className="previa-anuncio__mais">+{outras.length - MAXIMO_DE_MINIATURAS}</li>
          ) : null}
        </ul>
      ) : null}

      <dl className="previa-anuncio__detalhes">
        {rascunho.descricao ? (
          <div>
            <dt>Descrição</dt>
            <dd>{rascunho.descricao}</dd>
          </div>
        ) : null}
        <div>
          <dt>WhatsApp</dt>
          <dd>{contato || 'Sem WhatsApp'}</dd>
        </div>
        <div>
          <dt>Fotos</dt>
          <dd>{fotos.length === 0 ? 'Sem fotos' : fotos.length === 1 ? '1 foto' : `${fotos.length} fotos`}</dd>
        </div>
      </dl>
    </article>
  )
}
