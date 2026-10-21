import { Link } from 'react-router-dom'
import Botao from '../../components/Botao.jsx'
import SeloStatus from '../../components/SeloStatus.jsx'
import { nomeDaCategoria, textoDoPreco } from '../../utils/rascunhoAnuncio.js'

// Desenha o visto da confirmação.
// Não recebe argumentos.
// Devolve o círculo verde com o check.
function IconeEnviado() {
  return (
    <span className="publicar-enviado__icone" aria-hidden="true">
      <svg viewBox="0 0 44 44">
        <path
          d="M12 23.5 19 30.5 32 15"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

// Tela depois do envio. O anúncio ficou pendente.
// Recebe a lista gravada (título, categoria, preço, bairro) e o clique para publicar outro.
// Devolve a mensagem "Enviado para a moderação" e os caminhos seguintes.
export default function EnviadoModeracao({ anuncios, onOutro }) {
  return (
    <section className="publicar-enviado">
      <IconeEnviado />
      <h1>Enviado para a moderação</h1>
      <p>
        A equipe do ISAC confere antes de o anúncio aparecer na vitrine. Você acompanha o resultado em Meus anúncios.
      </p>

      <ul className="publicar__resumo">
        {anuncios.map((anuncio) => (
          <li key={anuncio.id}>
            <span className="publicar__resumo-linha">
              <strong>{anuncio.titulo}</strong>
              <SeloStatus status="pendente" />
            </span>
            <span>
              {nomeDaCategoria(anuncio.categoria)}
              {' · '}
              {textoDoPreco(anuncio.precoTexto, anuncio.tipoPreco)}
              {anuncio.bairro ? ` · ${anuncio.bairro}` : ''}
            </span>
          </li>
        ))}
      </ul>

      <div className="publicar__acao">
        <Link className="publicar-enviado__link" to="/meus-anuncios">Ver meus anúncios</Link>
        <Botao tipo="secundario" className="botao--largo" onClick={onOutro}>
          Publicar outro anúncio
        </Botao>
      </div>
    </section>
  )
}
