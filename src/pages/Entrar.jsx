import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Botao from '../components/Botao.jsx'
import { Campo, CampoSenha } from '../components/Campo.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { IconeEscudo } from '../components/Icones.jsx'
import { entrar, telefoneValido } from '../services/auth.js'
import './Conta.css'

// Confere telefone e senha antes de chamar o banco.
// Recebe o telefone e a senha digitados.
// Devolve uma frase de erro, ou vazio quando pode entrar.
function validarEntrada(telefone, senha) {
  if (!telefoneValido(telefone)) {
    return 'Use o telefone com DDD, só números.'
  }

  if (!senha) {
    return 'Digite a senha.'
  }

  return ''
}

// Tela para entrar com o telefone e a senha.
// Não recebe propriedades.
// Devolve o formulário. Se der certo, abre a vitrine.
export default function Entrar() {
  const navigate = useNavigate()
  const [telefone, setTelefone] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [lembrete, setLembrete] = useState(false)
  const [enviando, setEnviando] = useState(false)

  // Manda o telefone e a senha para o serviço de login.
  // Recebe o envio do formulário.
  // Não devolve valor. A sessão muda sozinha quando o login funciona.
  async function aoEnviar(evento) {
    evento.preventDefault()
    const erroLocal = validarEntrada(telefone, senha)

    if (erroLocal) {
      setErro(erroLocal)
      return
    }

    setEnviando(true)
    setErro('')
    const resultado = await entrar({ telefone, senha })
    setEnviando(false)

    if (resultado.erro) {
      setErro(resultado.erro)
      return
    }

    navigate('/')
  }

  return (
    <CascaPagina>
      <main className="conta">
        <header className="conta__faixa">
          <p className="conta__olho">BEM-VINDO DE VOLTA</p>
          <h1>Entre para continuar</h1>
          <p className="conta__resumo">Acesse seus anúncios e publique para o bairro.</p>
        </header>

        <form className="conta__formulario" onSubmit={aoEnviar} noValidate>
          {erro ? (
            <Alerta tipo="erro" titulo="Não deu para entrar">
              {erro}
            </Alerta>
          ) : null}

          <Campo
            id="telefone"
            rotulo="Telefone com DDD"
            tipo="tel"
            valor={telefone}
            onChange={setTelefone}
            placeholder="(81) 9 9999-9999"
            ajuda="Use o telefone cadastrado na sua conta."
            autoComplete="tel"
            inputMode="tel"
          />

          <CampoSenha
            id="senha"
            rotulo="Senha"
            valor={senha}
            onChange={setSenha}
            placeholder="Sua senha"
            autoComplete="current-password"
          />

          <div className="conta__linha">
            <span>Problemas para entrar?</span>
            <button type="button" onClick={() => setLembrete(true)}>
              Esqueci minha senha
            </button>
          </div>

          {lembrete ? (
            <p className="conta__lembrete">
              Nesta versão o aplicativo não envia uma senha nova. Fale com o ISAC para recuperar o acesso.
            </p>
          ) : null}

          <Botao tipo="primario" icone className="botao--largo" type="submit" desabilitado={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </Botao>

          <p className="conta__troca">
            Ainda não tem conta? <Link to="/cadastro">Criar conta grátis</Link>
          </p>

          <aside className="conta__nota">
            <IconeEscudo />
            <p>
              <strong>Proteja sua conta</strong>
              Não compartilhe sua senha com ninguém, nem com a equipe do ISAC.
            </p>
          </aside>
        </form>
      </main>
    </CascaPagina>
  )
}
