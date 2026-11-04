import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import { sair } from '../services/auth.js'
import { atalhosDaConta, nomeDoPerfil } from './itensNavegacao.js'
import './MenuDaConta.css'

// Primeira letra do nome, para o círculo do botão.
// Recebe o nome (pode vir vazio). Devolve uma letra maiúscula.
function inicialDoNome(nome) {
  const limpo = (nome || '').trim()
  return limpo ? limpo[0].toUpperCase() : '?'
}

// Primeiro nome, para o botão não ficar comprido.
// Recebe o nome completo. Devolve só o primeiro nome (ou "Minha conta").
function primeiroNome(nome) {
  const limpo = (nome || '').trim()
  return limpo ? limpo.split(/\s+/)[0] : 'Minha conta'
}

// Seta pequena (▾) do botão. Escondida do leitor de tela.
function IconeSetaBaixo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Fecha o menu quando a pessoa aperta Esc ou clica fora dele.
// Recebe se está aberto, a caixa do menu (ref) e a função que fecha.
// Não devolve valor.
function useFecharAoSair(aberto, caixaRef, fechar) {
  useEffect(() => {
    if (!aberto) {
      return undefined
    }

    function aoApertarTecla(evento) {
      if (evento.key === 'Escape') {
        fechar(true)
      }
    }

    function aoClicarFora(evento) {
      if (caixaRef.current && !caixaRef.current.contains(evento.target)) {
        fechar(false)
      }
    }

    document.addEventListener('keydown', aoApertarTecla)
    document.addEventListener('mousedown', aoClicarFora)

    return () => {
      document.removeEventListener('keydown', aoApertarTecla)
      document.removeEventListener('mousedown', aoClicarFora)
    }
  }, [aberto, caixaRef, fechar])
}

// Menu da conta, no cabeçalho do COMPUTADOR (no celular quem faz esse papel é a barra de baixo).
// O botão mostra a inicial e o primeiro nome. Ao clicar, abre um submenu com os atalhos
// daquele perfil (morador, comércio ou equipe), em grupos, e o botão Sair.
// Fecha com Esc (o foco volta para o botão), clicando fora ou escolhendo um link.
// Não recebe propriedades. Devolve o botão com o submenu, ou nada para o visitante.
export default function MenuDaConta() {
  const { papel, logado, nome } = useSessao()
  const navigate = useNavigate()
  const [aberto, setAberto] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const caixaRef = useRef(null)
  const botaoRef = useRef(null)
  const idSubmenu = useId()
  const grupos = atalhosDaConta(papel)

  // Fecha o submenu. Recebe se o foco deve voltar para o botão (true quando foi pelo teclado).
  // useCallback: a mesma função entre os desenhos, para não religar os avisos de teclado e clique à toa.
  const fechar = useCallback((devolverFoco) => {
    setAberto(false)

    if (devolverFoco) {
      botaoRef.current?.focus()
    }
  }, [])

  useFecharAoSair(aberto, caixaRef, fechar)

  // Sai da conta e volta para o início. Se der erro, o menu continua aberto.
  // Não recebe argumentos. Não devolve valor.
  async function aoSair() {
    setSaindo(true)
    const erro = await sair()
    setSaindo(false)

    if (!erro) {
      setAberto(false)
      navigate('/')
    }
  }

  if (!logado || !grupos.length) {
    return null
  }

  return (
    <div className="menu-conta" ref={caixaRef}>
      <button
        ref={botaoRef}
        type="button"
        className="menu-conta__botao"
        aria-haspopup="true"
        aria-expanded={aberto}
        aria-controls={idSubmenu}
        onClick={() => setAberto((atual) => !atual)}
      >
        <span className="menu-conta__inicial" aria-hidden="true">
          {inicialDoNome(nome)}
        </span>
        <span className="menu-conta__nome">{primeiroNome(nome)}</span>
        <span className="menu-conta__seta">
          <IconeSetaBaixo />
        </span>
      </button>

      {aberto ? (
        <div className="menu-conta__painel" id={idSubmenu}>
          <p className="menu-conta__perfil">
            <strong>{nome || 'Minha conta'}</strong>
            <span>{nomeDoPerfil(papel)}</span>
          </p>

          {grupos.map((grupo) => (
            <nav key={grupo.titulo} className="menu-conta__grupo" aria-label={grupo.titulo}>
              <p className="menu-conta__titulo">{grupo.titulo}</p>
              <ul>
                {grupo.itens.map((item) => (
                  <li key={item.id}>
                    <Link className="menu-conta__link" to={item.para} onClick={() => setAberto(false)}>
                      {item.rotulo}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <button type="button" className="menu-conta__sair" onClick={aoSair} disabled={saindo}>
            {saindo ? 'Saindo…' : 'Sair'}
          </button>
        </div>
      ) : null}
    </div>
  )
}
