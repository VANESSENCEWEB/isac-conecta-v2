import { useCallback, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import { IconeBusca, IconeEntrar, IconeFiltro, IconeMais, IconeMenu } from './Icones.jsx'
import { LINKS_DO_INICIO, acaoDoCabecalho, itemAtivoDaRota, itensDoCabecalho } from './itensNavegacao.js'
import BuscaAnimada, { DicaDaBusca } from './BuscaAnimada.jsx'
import usePrefereMenosMovimento from './motion/usePrefereMenosMovimento.js'
import useDigitacao from '../hooks/useDigitacao.js'
import MenuAcessibilidade from './MenuAcessibilidade.jsx'
import MenuDaConta from './MenuDaConta.jsx'
import MenuLateral from './MenuLateral.jsx'
import './Cabecalho.css'

// Selo "Perto de você · até 10 km" com o pin 3D pulando, em todas as telas (celular e computador).
// No computador ele fica logo depois do logo, dentro da pílula. Leva para a vitrine. O pulo para quando a pessoa pede menos movimento.
// Não recebe propriedades.
// Devolve o link.
function SeloPertoDeVoce() {
  return (
    <Link className="cabecalho__perto" to="/vitrine" aria-label="Ver anúncios perto de você, até 10 km">
      <span className="cabecalho__pino" aria-hidden="true">
        <picture>
          <source srcSet="/icones/pino-3d.webp" type="image/webp" />
          <img src="/icones/pino-3d.png" alt="" width="18" height="30" />
        </picture>
      </span>
      <span className="cabecalho__perto-texto" aria-hidden="true">
        <strong>Perto de você</strong>
        <span>até 10 km</span>
      </span>
    </Link>
  )
}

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

// Campo de busca do computador, com o botão de Filtros.
// Enquanto está vazio e sem foco, mostra a mesma dica animada da página inicial
// ("Buscar produtos", "imóveis", "serviços", "vagas"), em todas as páginas.
// Quem pediu menos movimento vê a dica parada.
// Recebe o texto, o que fazer ao digitar e o que fazer no botão Filtros.
// Devolve o formulário de busca.
function BuscaDoCabecalho({ busca, onBusca, onFiltros }) {
  const [focado, setFocado] = useState(false)
  const parado = usePrefereMenosMovimento()
  const mostrarDica = !busca && !focado
  const palavra = useDigitacao(mostrarDica && !parado)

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
          maxLength={80}
          autoComplete="off"
          onChange={(evento) => onBusca(evento.target.value)}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
        />
        {mostrarDica ? <DicaDaBusca palavra={palavra} parado={parado} className="cabecalho__dica" /> : null}
      </label>
      <button className="cabecalho__filtros" type="button" aria-label="Abrir filtros" onClick={onFiltros}>
        <IconeFiltro />
        <span className="cabecalho__filtros-nome" aria-hidden="true">Filtros</span>
      </button>
    </form>
  )
}

// Faixa do topo. No computador ela vira uma pílula branca que flutua sobre a página.
// NO CELULAR (até 899 px) o cabeçalho é IGUAL em todas as telas, como na página inicial:
//   logo, "Perto de você" e menu na primeira linha; a busca animada na segunda.
//   O "+ Anunciar" e os links ficam na barra de baixo.
// NO COMPUTADOR (não existe a barra de baixo, então tudo fica aqui em cima):
//   • variante "app" (padrão): logo, "Perto de você", busca com Filtros, links do perfil,
//     Entrar (visitante) ou o menu da conta (quem entrou), o botão de ação e o ☰.
//   • variante "inicio" (página inicial): logo, "Perto de você", Como funciona, Vitrine,
//     Para o comércio, Entrar ou menu da conta, o botão de ação e o ☰.
//   • o botão de ação é "Anunciar"; para a equipe é "Importar grupo" (a equipe não publica anúncio).
// O botão ☰ abre o menu lateral (MenuLateral), só no celular. No computador ele dá lugar ao
// botão de Acessibilidade; as outras páginas ficam nos links, no menu da conta e no rodapé.
// Recebe a variante, o texto da busca e o que fazer em cada botão.
// Devolve o cabeçalho.
export default function Cabecalho({ variante = 'app', busca = '', onBusca, onFiltros, onAnunciar }) {
  const { papel, logado } = useSessao()
  const [menuAberto, setMenuAberto] = useState(false)
  const botaoMenuRef = useRef(null)

  // Fecha o menu e devolve o foco para o botão ☰ (quem usa teclado não se perde).
  // Não recebe argumentos. Não devolve valor.
  const fecharMenu = useCallback(() => {
    setMenuAberto(false)
    botaoMenuRef.current?.focus()
  }, [])
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const ativo = itemAtivoDaRota(pathname, papel)
  const noInicio = variante === 'inicio'
  const itens = noInicio ? LINKS_DO_INICIO : itensDoCabecalho(papel)
  const acao = acaoDoCabecalho(papel)
  const ehEquipe = papel === 'moderador'
  const classes = ['cabecalho', `cabecalho--${variante}`]

  if (ehEquipe) {
    classes.push('cabecalho--equipe')
  }

  // Quem entrou tem o menu da conta: em telas médias os links saem e a busca ganha espaço.
  if (logado) {
    classes.push('cabecalho--logado')
  }

  // O botão de ação: o "Anunciar" usa o que a página mandou (onAnunciar);
  // o "Importar grupo" da equipe vai direto para a tela de importar.
  // Não recebe argumentos. Não devolve valor.
  function aoClicarNaAcao() {
    if (ehEquipe || !onAnunciar) {
      navigate(acao.para)
      return
    }

    onAnunciar()
  }

  return (
    <header className={classes.join(' ')}>
      <Link to="/" className="cabecalho__logo" aria-label="ISAC Conecta, ir para o início">
        <img src="/logo/logo-colorida.png" alt="" width="109" height="44" />
      </Link>

      {/* Celular (todas as telas): selo "Perto de você" e a busca animada, iguais à página inicial.
          Na página inicial a busca cuida de si; nas outras telas ela fica ligada à busca da página. */}
      <SeloPertoDeVoce />
      <div className="cabecalho__busca-inicio">
        {noInicio ? <BuscaAnimada /> : <BuscaAnimada valor={busca} onMudar={onBusca} onFiltros={onFiltros} />}
      </div>

      {/* Computador: a busca em pílula dentro do cabeçalho (fora da página inicial). */}
      {noInicio ? null : <BuscaDoCabecalho busca={busca} onBusca={onBusca} onFiltros={onFiltros} />}

      <nav className="cabecalho__links" aria-label="Navegação do site">
        {itens.map((item) => (
          <LinkDoCabecalho key={item.id} item={item} ligado={!noInicio && ativo === item.id} />
        ))}
      </nav>

      {/* Computador: o botão de Acessibilidade (no celular as opções ficam no ☰). */}
      <MenuAcessibilidade />

      {logado ? null : (
        <Link className="cabecalho__entrar" to="/entrar" aria-current={pathname === '/entrar' ? 'page' : undefined}>
          <span className="cabecalho__entrar-icone" aria-hidden="true">
            <IconeEntrar />
          </span>
          Entrar
        </Link>
      )}

      {/* Computador: quem entrou ganha o botão da conta, com o submenu do perfil. */}
      <MenuDaConta />

      <button className="cabecalho__anunciar" type="button" onClick={aoClicarNaAcao}>
        <span className="cabecalho__mais" aria-hidden="true">
          <IconeMais />
        </span>
        {acao.rotulo}
      </button>

      <button
        ref={botaoMenuRef}
        className="cabecalho__menu"
        type="button"
        aria-label="Abrir menu"
        aria-haspopup="dialog"
        aria-expanded={menuAberto}
        onClick={() => setMenuAberto(true)}
      >
        <IconeMenu />
      </button>

      <MenuLateral aberto={menuAberto} onFechar={fecharMenu} />
    </header>
  )
}
