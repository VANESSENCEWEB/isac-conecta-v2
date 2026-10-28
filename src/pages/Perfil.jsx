import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { useSessao } from '../hooks/useSessao.js'
import { sair } from '../services/auth.js'
import { buscarMinhaConta } from '../services/perfil.js'
import AbaAjuda from './perfil/AbaAjuda.jsx'
import AbaDados from './perfil/AbaDados.jsx'
import AbaHistorico from './perfil/AbaHistorico.jsx'
import AbaResumo from './perfil/AbaResumo.jsx'
import AbaSalvos from './perfil/AbaSalvos.jsx'
import AbaSenha from './perfil/AbaSenha.jsx'
import CartaoPerfil from './perfil/CartaoPerfil.jsx'
import { abasDoPapel } from './perfil/itensDoPerfil.js'
import MenuPerfil from './perfil/MenuPerfil.jsx'
import PerfilEquipe from './perfil/PerfilEquipe.jsx'
import './Conta.css'
import './perfil/Perfil.css'

// Perfil da conta. No computador: o cartão e o menu na lateral, o conteúdo à direita.
// No celular: o cartão em cima, o menu numa faixa que rola para o lado e o conteúdo embaixo.
// A aba aberta fica no endereço (/perfil?aba=salvos), para o "voltar" do celular funcionar.
// Não recebe propriedades.
// Devolve a página.
export default function Perfil() {
  const navigate = useNavigate()
  const { contaReal } = useSessao()
  const [params, setParams] = useSearchParams()
  const [carga, setCarga] = useState({ pronta: false, conta: null, erro: '' })
  const [saindo, setSaindo] = useState(false)
  const [erroSair, setErroSair] = useState('')

  // Busca os dados da conta quando a tela abre.
  useEffect(() => {
    if (!contaReal) {
      return undefined
    }

    let viva = true

    buscarMinhaConta().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [contaReal])

  // Sai da conta e volta para a vitrine.
  // Não recebe argumentos.
  // Não devolve valor.
  async function aoSair() {
    setSaindo(true)
    const erro = await sair()
    setSaindo(false)

    if (erro) {
      setErroSair(erro)
      return
    }

    navigate('/')
  }

  // Abre outra aba (e sobe a tela no celular).
  // Recebe o nome da aba.
  // Não devolve valor.
  function abrirAba(proxima) {
    setParams({ aba: proxima })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!contaReal) {
    return (
      <CascaPagina>
        <main className="perfil-pagina">
          <h1>Perfil</h1>
          <p>Esta tela está no perfil de teste, que não é uma conta de verdade.</p>
          <p><Link to="/cadastro">Criar conta grátis</Link> · <Link to="/entrar">Entrar</Link></p>
        </main>
      </CascaPagina>
    )
  }

  const conta = carga.conta
  const papel = conta?.papel || 'morador'
  const pedida = params.get('aba') || 'resumo'
  const aba = abasDoPapel(papel).includes(pedida) ? pedida : 'resumo'

  return (
    <CascaPagina>
      <main className="perfil-pagina">
        {!carga.pronta ? <p aria-busy="true">Carregando sua conta…</p> : null}

        {carga.pronta && !conta ? (
          <Alerta tipo="erro" titulo="Não deu para abrir o perfil">
            {carga.erro || 'Tente de novo em alguns minutos.'}
          </Alerta>
        ) : null}

        {/* A equipe do ISAC tem um perfil próprio (redesign do Figma "Perfil da equipe"). */}
        {conta && papel === 'moderador' ? (
          <PerfilEquipe
            conta={conta}
            aba={aba}
            onAba={abrirAba}
            onSair={aoSair}
            saindo={saindo}
            erroSair={erroSair}
            onSalvouDados={(mudou) => setCarga((atual) => ({ ...atual, conta: { ...atual.conta, ...mudou } }))}
          />
        ) : null}

        {conta && papel !== 'moderador' ? (
          <div className="perfil-grade">
            <aside className="perfil-lateral">
              <CartaoPerfil conta={conta} />
              <MenuPerfil papel={papel} aba={aba} onAba={abrirAba} onSair={aoSair} saindo={saindo} />
              {erroSair ? <Alerta tipo="erro" titulo="Não deu para sair">{erroSair}</Alerta> : null}
            </aside>

            <div className="perfil-conteudo">
              {aba === 'resumo' ? <AbaResumo papel={papel} /> : null}
              {aba === 'salvos' ? <AbaSalvos /> : null}
              {aba === 'historico' ? <AbaHistorico /> : null}
              {aba === 'dados' ? (
                <AbaDados conta={conta} onSalvou={(mudou) => setCarga((atual) => ({ ...atual, conta: { ...atual.conta, ...mudou } }))} />
              ) : null}
              {aba === 'senha' ? <AbaSenha /> : null}
              {aba === 'ajuda' ? <AbaAjuda /> : null}
            </div>
          </div>
        ) : null}
      </main>
    </CascaPagina>
  )
}
