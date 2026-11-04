import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { linksDeContato } from '../dados/contatosIsac.js'
import useAcessibilidade from '../hooks/useAcessibilidade.js'
import useGavetaAberta from '../hooks/useGavetaAberta.js'
import { useSessao } from '../hooks/useSessao.js'
import { useTelaLarga } from '../hooks/useTelaLarga.js'
import { IconeCasa, IconeEscudo, IconeLista, IconePessoa, IconeSeta } from './Icones.jsx'
import { atalhosDaConta, nomeDoPerfil } from './itensNavegacao.js'
import './MenuLateral.css'

// Os links de "Explorar" e "Ajuda". Tudo são páginas que já existem no site.
const EXPLORAR = [
  { rotulo: 'Voltar ao início', para: '/', Icone: IconeCasa },
  { rotulo: 'Vitrine do bairro', para: '/vitrine', Icone: IconeLista },
  { rotulo: 'Como funciona', para: '/#como-funciona', Icone: IconeCaminho },
  { rotulo: 'Como anunciar', para: '/publicar', Icone: IconeMegafone },
]

// "Termos e privacidade" abre a página de regras, que já tem as abas
// Termos de uso, Política de privacidade e Termo de Destaque (menos linhas no menu).
const AJUDA = [
  { rotulo: 'Perguntas frequentes', para: '/#perguntas', Icone: IconeAjuda },
  { rotulo: 'Termos e privacidade', para: '/termos', Icone: IconeDocumento },
]

// As três opções de acessibilidade, na ordem do Figma.
const OPCOES = [
  { id: 'textoMaior', rotulo: 'Texto maior', Icone: IconeTextoMaior },
  { id: 'altoContraste', rotulo: 'Alto contraste', Icone: IconeContraste },
  { id: 'menosAnimacao', rotulo: 'Menos animação', Icone: IconeOnda },
]

// Ícones que só o menu usa (o resto vem de Icones.jsx). Escondidos do leitor de tela.
function IconeAjuda() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

// Três pontos ligados por uma linha: os passos de "Como funciona".
function IconeCaminho() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="6" cy="6" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="18" cy="12" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="6" cy="18" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.2 7.1 15.8 10.9M15.8 13.1 8.2 16.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function IconeMegafone() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10v4h3l7 4V6L7 10H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M17.5 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function IconeDocumento() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3h8l4 4v14H6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 12h6M9 16h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function IconeTextoMaior() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 18 7.5 6 12 18M4.6 14h5.8M14 18l3-8 3 8M15 15.5h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconeContraste() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </svg>
  )
}

function IconeOnda() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12h3l2-5 3 10 2-5h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconeFechar() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

// Ícone de cada rede (WhatsApp, Instagram e e-mail).
// Recebe o id da rede.
// Devolve o desenho.
function IconeDaRede({ id }) {
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17" cy="7" r="1" fill="currentColor" />
      </svg>
    )
  }

  if (id === 'email') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="6" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19l1.2-3.6A7.5 7.5 0 1 1 9 18.3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

// Um grupo de links (Explorar, Ajuda ou Sua área), num cartão branco.
// Recebe o título e a lista de itens { rotulo, para, Icone }. O Icone é opcional:
// sem ele, aparece só um pontinho verde (os atalhos da conta não têm ícone próprio).
// Devolve o grupo.
function GrupoDeLinks({ titulo, itens }) {
  return (
    <section className="menu-lateral__grupo" aria-label={titulo}>
      <h3 className="menu-lateral__titulo-grupo">{titulo}</h3>
      <ul className="menu-lateral__lista">
        {itens.map(({ rotulo, para, Icone }) => (
          <li key={rotulo}>
            <Link className="menu-lateral__item" to={para}>
              <span className={Icone ? 'menu-lateral__icone' : 'menu-lateral__icone menu-lateral__icone--ponto'}>
                {Icone ? <Icone /> : null}
              </span>
              <span className="menu-lateral__item-nome">{rotulo}</span>
              <span className="menu-lateral__seta">
                <IconeSeta />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// Menu lateral (gaveta que abre pelo botão ☰ do cabeçalho), igual ao Figma "Menu · Visitante · v2".
// Pensado para caber inteiro numa tela de celular, sem rolar (ajuste de 04/nov):
//   • topo verde, mais baixo, com o nome ISAC Conecta e o botão fechar;
//   • logo abaixo, Entrar e Criar conta (ou "Meu perfil"): é o que mais importa;
//   • no computador, quem entrou vê também "Sua área", com os atalhos do perfil;
//   • depois as páginas (Explorar e Ajuda) e, por último, Acessibilidade em três blocos lado a lado;
//   • redes do ISAC (só as preenchidas em src/dados/contatosIsac.js) e "Sou da equipe ISAC".
// Fecha com o X, com Esc, tocando fora ou ao escolher um link.
// Enquanto está aberto, a página de trás não rola e o Tab não sai do menu.
// Recebe: aberto (true/false) e onFechar (função que fecha).
// Devolve o menu, ou nada quando está fechado.
export default function MenuLateral({ aberto, onFechar }) {
  const { logado, papel } = useSessao()
  const telaLarga = useTelaLarga()
  const { preferencias, alternar } = useAcessibilidade()
  const { pathname } = useLocation()
  const painelRef = useRef(null)
  const contatos = linksDeContato()
  // Na página inicial não faz sentido "Voltar ao início": a pessoa já está nele.
  const explorar = pathname === '/' ? EXPLORAR.filter((item) => item.para !== '/') : EXPLORAR
  // No computador não existe a barra de baixo: quem entrou vê aqui os atalhos do perfil.
  // No celular eles ficam fora, para o menu continuar cabendo numa tela só (a barra de baixo já leva lá).
  const suaArea = logado && telaLarga ? atalhosDaConta(papel).flatMap((grupo) => grupo.itens) : []

  // Esc fecha, o Tab não escapa e a página de trás não rola (hook useGavetaAberta).
  useGavetaAberta(aberto, onFechar, painelRef)

  // Fecha o menu quando a pessoa toca num link (a página muda logo em seguida).
  // Recebe o clique.
  // Não devolve valor.
  function aoClicarNoPainel(evento) {
    if (evento.target.closest('a')) {
      onFechar()
    }
  }

  if (!aberto) {
    return null
  }

  return createPortal(
    <div className="menu-lateral">
      <div className="menu-lateral__fundo" onClick={onFechar} aria-hidden="true" />

      <div
        ref={painelRef}
        className="menu-lateral__painel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-lateral-titulo"
        onClick={aoClicarNoPainel}
      >
        <header className="menu-lateral__topo">
          <div className="menu-lateral__marca">
            <h2 id="menu-lateral-titulo">
              ISAC <span>Conecta</span>
            </h2>
            <button type="button" className="menu-lateral__fechar" onClick={onFechar} aria-label="Fechar menu">
              <IconeFechar />
            </button>
          </div>
        </header>

        <div className="menu-lateral__corpo">
          {/* Entrar e Criar conta primeiro: é a ação que a pessoa mais procura no menu. */}
          {logado ? (
            <div className="menu-lateral__acesso">
              <Link className="botao botao--destaque" to="/perfil">
                <span className="menu-lateral__icone-botao" aria-hidden="true">
                  <IconePessoa />
                </span>
                Meu perfil
              </Link>
            </div>
          ) : (
            <div className="menu-lateral__acesso">
              <Link className="botao botao--destaque" to="/entrar">Entrar</Link>
              <Link className="botao botao--secundario" to="/cadastro">Criar conta</Link>
            </div>
          )}
          {suaArea.length ? <GrupoDeLinks titulo={`Sua área · ${nomeDoPerfil(papel)}`} itens={suaArea} /> : null}
          <GrupoDeLinks titulo="Explorar" itens={explorar} />
          <GrupoDeLinks titulo="Ajuda" itens={AJUDA} />

          <section className="menu-lateral__grupo" aria-label="Acessibilidade">
            <h3 className="menu-lateral__titulo-grupo">Acessibilidade</h3>
            <div className="menu-lateral__opcoes">
              {OPCOES.map(({ id, rotulo, Icone }) => (
                <button
                  key={id}
                  type="button"
                  className="menu-lateral__opcao"
                  aria-pressed={preferencias[id]}
                  onClick={() => alternar(id)}
                >
                  <span className="menu-lateral__icone">
                    <Icone />
                  </span>
                  {rotulo}
                </button>
              ))}
            </div>
          </section>

        </div>

        <footer className="menu-lateral__rodape">
          {contatos.length ? (
            <ul className="menu-lateral__redes" aria-label="Fale com o ISAC">
              {contatos.map((contato) => (
                <li key={contato.id}>
                  <a className="menu-lateral__rede" href={contato.href} target="_blank" rel="noopener noreferrer" aria-label={contato.rotulo}>
                    <IconeDaRede id={contato.id} />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}

          {logado ? null : (
            <Link className="menu-lateral__equipe" to="/equipe/entrar">
              <span className="menu-lateral__icone" aria-hidden="true">
                <IconeEscudo />
              </span>
              Sou da equipe ISAC · entrar
            </Link>
          )}

          <p className="menu-lateral__assinatura">ISAC Conecta · Instituto Social e Ambiental do Cabo</p>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
