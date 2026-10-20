import { Link } from 'react-router-dom'
import { IconeBusca, IconeFiltro, IconeMais, IconeMenu } from './Icones.jsx'
import './Cabecalho.css'

// Faixa do topo: logo, busca, Anunciar e menu, nessa ordem para o teclado.
// No celular a busca desce para a segunda linha. No tablet fica tudo na mesma.
// Recebe o texto da busca, o que fazer ao digitar e o que fazer no botão de filtros.
// Devolve o cabeçalho.
export default function Cabecalho({ busca, onBusca, onFiltros, onAnunciar, onMenu }) {
  return (
    <header className="cabecalho">
      <Link to="/" className="cabecalho__logo" aria-label="ISAC Conecta, ir para a vitrine">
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
