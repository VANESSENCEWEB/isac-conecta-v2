import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import SeloStatus from '../../components/SeloStatus.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { listarMeusAnuncios } from '../../services/meusAnuncios.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { formatarQuando } from '../../utils/formatarQuando.js'
import {
  contarPorStatus,
  NOMES_DOS_FILTROS,
  ordenarMeusAnuncios,
  STATUS_DOS_FILTROS,
} from '../../utils/meusAnuncios.js'
import './MeusAnuncios.css'

// Um anúncio da lista: foto ou ícone, título, preço, status e, se houver, o retorno da equipe.
// Recebe o anúncio e a posição dele na lista (usada só para a animação de entrada em sequência).
// Devolve o card, que abre o detalhe do anúncio da pessoa.
function ItemMeuAnuncio({ anuncio, posicao }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const temRetorno = (anuncio.status === 'ajuste' || anuncio.status === 'recusado') && anuncio.motivo

  return (
    <li className="entra" style={{ '--n': Math.min(posicao, 8) }}>
      <Link className={`meus__item meus__item--${anuncio.status}`} to={`/meus-anuncios/${anuncio.id}`}>
        {anuncio.fotos[0] ? (
          <img className="meus__foto" src={anuncio.fotos[0]} alt="" />
        ) : (
          <span className={`meus__foto meus__foto--${categoria.circulo}`} aria-hidden="true">
            <img src={categoria.icone} alt="" width="36" height="36" />
          </span>
        )}
        <span className="meus__info">
          <SeloStatus status={anuncio.status} />
          <span className="meus__titulo">{anuncio.titulo}</span>
          <span className="meus__linha">
            {preco.principal}
            {preco.sufixo} · {formatarQuando(anuncio.horasAtras)}
          </span>
          {temRetorno ? (
            <span className="meus__retorno">
              <strong>{anuncio.status === 'ajuste' ? 'Pediram ajuste:' : 'Motivo:'}</strong> {anuncio.motivo}
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  )
}

// Tela Meus anúncios (Etapa 8): todos os anúncios da pessoa, com filtro por status.
// O que pede ação (ajuste) aparece primeiro.
// Não recebe propriedades.
// Devolve a página.
export default function MeusAnuncios() {
  const [carga, setCarga] = useState({ pronta: false, anuncios: [], erro: '' })
  const [filtro, setFiltro] = useState('todos')

  // Busca os anúncios ao abrir a tela.
  useEffect(() => {
    let viva = true

    listarMeusAnuncios().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, anuncios: ordenarMeusAnuncios(resultado.anuncios), erro: resultado.erro })
      }
    })

    return () => {
      viva = false
    }
  }, [])

  const contagem = contarPorStatus(carga.anuncios)
  const visiveis = filtro === 'todos' ? carga.anuncios : carga.anuncios.filter((anuncio) => anuncio.status === filtro)

  const temFiltros = carga.pronta && carga.anuncios.length > 0

  return (
    <CascaPagina>
      <main className="meus meus--lista">
        <header className="meus__cabeca">
          <h1>Meus anúncios</h1>
          <Link className="meus__novo" to="/publicar">+ Publicar novo</Link>
        </header>

        {contagem.ajuste > 0 ? (
          <Alerta tipo="erro" titulo="A equipe pediu ajuste">
            {contagem.ajuste === 1
              ? '1 anúncio precisa de uma correção para ir ao ar.'
              : `${contagem.ajuste} anúncios precisam de uma correção para ir ao ar.`}
          </Alerta>
        ) : null}

        {/* No celular, filtros em cima e lista embaixo. No computador, os filtros viram
            uma lateral fixa à esquerda e a lista ocupa o resto da largura. */}
        <div className={temFiltros ? 'meus__corpo meus__corpo--com-lateral' : 'meus__corpo'}>
          {temFiltros ? (
            <aside className="meus__lateral" aria-label="Filtros dos anúncios">
              <p className="meus__lateral-titulo">Status</p>
              <div className="meus__filtros" role="group" aria-label="Filtrar por status">
                {STATUS_DOS_FILTROS.filter((status) => status === 'todos' || contagem[status] > 0).map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={filtro === status}
                    className={filtro === status ? 'meus__filtro meus__filtro--ativo' : 'meus__filtro'}
                    onClick={() => setFiltro(status)}
                  >
                    {NOMES_DOS_FILTROS[status]} <span className="meus__contagem">{contagem[status]}</span>
                  </button>
                ))}
              </div>
            </aside>
          ) : null}

          <div className="meus__conteudo">
            {!carga.pronta ? <p aria-busy="true">Carregando seus anúncios…</p> : null}

            {carga.erro ? (
              <Alerta tipo="erro" titulo="Não foi possível carregar">
                {carga.erro}
              </Alerta>
            ) : null}

            {carga.pronta && !carga.erro && carga.anuncios.length === 0 ? (
              <div className="meus__vazio">
                <h2>Você ainda não publicou nada</h2>
                <p>Cole a mensagem do jeito que você manda no grupo, e a IA monta o anúncio.</p>
                <Link className="botao botao--primario botao--largo" to="/publicar">Publicar meu primeiro anúncio</Link>
              </div>
            ) : null}

            <ul className="meus__lista">
              {visiveis.map((anuncio, posicao) => (
                <ItemMeuAnuncio key={anuncio.id} anuncio={anuncio} posicao={posicao} />
              ))}
            </ul>

            {filtro !== 'todos' && visiveis.length === 0 && carga.anuncios.length > 0 ? (
              <Botao tipo="secundario" onClick={() => setFiltro('todos')}>Ver todos</Botao>
            ) : null}
          </div>
        </div>
      </main>
    </CascaPagina>
  )
}
