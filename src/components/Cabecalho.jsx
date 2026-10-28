import { Link, useLocation } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import { IconeBusca, IconeEntrar, IconeFiltro, IconeMais, IconeMenu } from './Icones.jsx'
import { LINKS_DO_INICIO, itemAtivoDaRota, itensDoCabecalho } from './itensNavegacao.js'
import './Cabecalho.css'

// Um link do cabeçalho (verde quando é a tela aberta).
// Recebe o item ({ id, rotulo, rotuloCabecalho, para }) e se ele está ligado.
// Devolve o link.
function LinkDoCabecalho({ item, ligado }) {
  return (
    <Link
      to={item.para}
      className={ligado ? 'cabecalho__link cabecalho__link--ativo' : 'cabecalho__link'}
      aria-current={ligado ? 'page' : undefined}
    >
      {item.rotuloCabecalho || item.rotulo}
    </Link>
  )
}

// Campo de busca com o botão de Filtros.
// Recebe o texto, o que fazer ao digitar e o que fazer no botão Filtros.
// Devolve o formulário de busca.
function BuscaDoCabecalho({ busca, onBusca, onFiltros }) {
  return (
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
        <span className="cabecalho__filtros-nome" aria-hidden="true">Filtros</span>
      </button>
    </form>
  )
}

// Faixa do topo. No computador ela vira uma pílula branca que flutua sobre a página.
//   • variante "app" (padrão): logo, busca com Filtros, links do perfil, Entrar, Anunciar e menu.
//   • variante "inicio" (página inicial): logo, Como funciona, Vitrine, Para o comércio,
//     Entrar, Anunciar e menu. Sem busca.
// No celular a busca desce para a segunda linha e os links ficam na barra de baixo.
// Recebe a variante, o texto da busca e o que fazer em cada botão.
// Devolve o cabeçalho.
export default function Cabecalho({ variante = 'app', busca = '', onBusca, onFiltros, onAnunciar, onMenu }) {
  const { papel, logado } = useSessao()
  const { pathname } = useLocation()
  const ativo = itemAtivoDaRota(pathname, papel)
  const noInicio = variante === 'inicio'
  const itens = noInicio ? LINKS_DO_INICIO : itensDoCabecalho(papel)
  const semAnunciar = papel === 'moderador'
  const classes = ['cabecalho', `cabecalho--${variante}`]

  if (semAnunciar) {
    classes.push('cabecalho--sem-anunciar')
  }

  return (
    <header className={classes.join(' ')}>
      <Link to="/" className="cabecalho__logo" aria-label="ISAC Conecta, ir para o início">
        <img src="/logo/logo-colorida.png" alt="" width="109" height="44" />
      </Link>

      {noInicio ? null : <BuscaDoCabecalho busca={busca} onBusca={onBusca} onFiltros={onFiltros} />}

      <nav className="cabecalho__links" aria-label="Navegação do site">
        {itens.map((item) => (
          <LinkDoCabecalho key={item.id} item={item} ligado={!noInicio && ativo === item.id} />
        ))}
      </nav>

      {logado ? null : (
        <Link className="cabecalho__entrar" to="/entrar" aria-current={pathname === '/entrar' ? 'page' : undefined}>
          <span className="cabecalho__entrar-icone" aria-hidden="true">
            <IconeEntrar />
          </span>
          Entrar
        </Link>
      )}

      {semAnunciar ? null : (
        <button className="cabecalho__anunciar" type="button" onClick={onAnunciar}>
          <span className="cabecalho__mais" aria-hidden="true">
            <IconeMais />
          </span>
          Anunciar
        </button>
      )}

      <button className="cabecalho__menu" type="button" aria-label="Abrir menu" onClick={onMenu}>
        <IconeMenu />
      </button>
    </header>
  )
}
