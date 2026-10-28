import { Link, useLocation } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import { IconeBusca, IconeFiltro, IconeMais, IconeMenu } from './Icones.jsx'
import { itemAtivoDaRota, itensDoCabecalho } from './itensNavegacao.js'
import './Cabecalho.css'

// Faixa do topo: logo, busca, links do perfil, Anunciar e menu.
// No celular a busca desce para a segunda linha e os links ficam escondidos.
// Recebe o texto da busca, o que fazer ao digitar e o que fazer no botão de filtros.
// Devolve o cabeçalho.
export default function Cabecalho({ busca, onBusca, onFiltros, onAnunciar, onMenu }) {
  const { papel } = useSessao()
  const { pathname } = useLocation()
  const itens = itensDoCabecalho(papel)
  const ativo = itemAtivoDaRota(pathname, papel)
  const semAnunciar = papel === 'moderador'
  const classe = semAnunciar ? 'cabecalho cabecalho--sem-anunciar' : 'cabecalho'

  return (
    <header className={classe}>
      <Link to="/" className="cabecalho__logo" aria-label="ISAC Conecta, ir para o início">
        <img src="/logo/logo-colorida.png" alt="" width="109" height="44" />
      </Link>
      <form className="cabecalho__busca" role="search" onSubmit={(evento) => evento.preventDefault()}>
        <label className="cabecalho__campo">
          <span className="cabecalho__icone-busca" aria-hidden="true">
            <IconeBusca />
          </span>
          <span className="cabecalho__rotulo">Buscar no bairro</span>
          <input
            id="busca"
            type="search"
            value={busca}
            placeholder="Buscar no bairro…"
            onChange={(evento) => onBusca(evento.target.value)}
          />
        </label>
        <button className="cabecalho__filtros" type="button" aria-label="Abrir filtros" onClick={onFiltros}>
          <IconeFiltro />
        </button>
      </form>
      <nav className="cabecalho__links" aria-label="Navegação do site">
        {itens.map((item) => {
          const ligado = ativo === item.id

          return (
            <Link
              key={item.id}
              to={item.para}
              className={ligado ? 'cabecalho__link cabecalho__link--ativo' : 'cabecalho__link'}
              aria-current={ligado ? 'page' : undefined}
            >
              {item.rotuloCabecalho || item.rotulo}
            </Link>
          )
        })}
      </nav>
      <button className="cabecalho__anunciar" type="button" onClick={onAnunciar}>
        <span className="cabecalho__mais" aria-hidden="true">
          <IconeMais />
        </span>
        Anunciar
      </button>
      <button className="cabecalho__menu" type="button" aria-label="Abrir menu" onClick={onMenu}>
        <IconeMenu />
      </button>
    </header>
  )
}
