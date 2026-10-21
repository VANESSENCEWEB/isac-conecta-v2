import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Botao from '../components/Botao.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { useSessao } from '../hooks/useSessao.js'
import { sair } from '../services/auth.js'
import './Conta.css'

const NOMES = {
  morador: 'Morador',
  comercio: 'Comércio',
  moderador: 'Moderador',
}

// Mostra o nome público e permite sair da conta.
// Não recebe propriedades.
// Devolve o perfil, ou um convite quando só a faixa de teste está ligada.
export default function Perfil() {
  const navigate = useNavigate()
  const { contaReal, nome, bairro, papelConta } = useSessao()
  const [erro, setErro] = useState('')
  const [saindo, setSaindo] = useState(false)

  // Encerra a sessão neste aparelho e volta para a vitrine.
  // Não recebe argumentos.
  // Não devolve valor.
  async function aoSair() {
    setSaindo(true)
    const erroSair = await sair()
    setSaindo(false)

    if (erroSair) {
      setErro(erroSair)
      return
    }

    navigate('/')
  }

  if (!contaReal) {
    return (
      <CascaPagina>
        <main className="perfil">
          <h1>Perfil</h1>
          <p className="perfil__dado">
            Esta tela está no perfil de teste. Ela não é uma conta de verdade.
          </p>
          <p className="conta__troca">
            <Link to="/cadastro">Criar conta grátis</Link>
          </p>
        </main>
      </CascaPagina>
    )
  }

  return (
    <CascaPagina>
      <main className="perfil">
        <h1>{nome || 'Sua conta'}</h1>

        {papelConta ? (
          <>
            <p className="perfil__dado">
              <span>Bairro</span>
              <strong>{bairro || 'Não informado'}</strong>
            </p>
            <p className="perfil__dado">
              <span>Papel</span>
              <strong>{NOMES[papelConta]}</strong>
            </p>
          </>
        ) : (
          <Alerta tipo="atencao" titulo="Não deu para ler o perfil">
            A conta está aberta, mas o nome e o papel não chegaram. Você ainda pode sair e tentar de novo.
          </Alerta>
        )}

        {erro ? (
          <Alerta tipo="erro" titulo="Não deu para sair">
            {erro}
          </Alerta>
        ) : null}

        <Botao tipo="secundario" className="botao--largo" desabilitado={saindo} onClick={aoSair}>
          {saindo ? 'Saindo…' : 'Sair'}
        </Botao>
      </main>
    </CascaPagina>
  )
}
