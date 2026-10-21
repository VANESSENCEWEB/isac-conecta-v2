import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Botao from '../components/Botao.jsx'
import { Campo, CampoSenha } from '../components/Campo.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { cadastrar, senhaValida, telefoneValido } from '../services/auth.js'
import './Conta.css'

// Confere os campos antes de criar a conta.
// Recebe nome, DDD, número, bairro, senha, confirmação e se os termos foram aceitos.
// Devolve uma frase de erro, ou vazio quando pode cadastrar.
function validarCadastro({ nome, ddd, numero, bairro, senha, confirmacao, aceitou }) {
  if (nome.trim().length < 2) {
    return 'Escreva seu nome, com pelo menos 2 letras.'
  }

  if (!telefoneValido(ddd, numero)) {
    return 'Use o telefone com DDD, só números.'
  }

  if (!bairro.trim()) {
    return 'Informe o bairro.'
  }

  if (!senhaValida(senha)) {
    return 'A senha precisa ter pelo menos 8 caracteres, com letras e números.'
  }

  if (senha !== confirmacao) {
    return 'As senhas não são iguais.'
  }

  if (!aceitou) {
    return 'É preciso aceitar os Termos de uso.'
  }

  return ''
}

// Tela para criar a conta com nome, telefone, bairro e senha.
// Não recebe propriedades.
// Devolve o formulário. Se der certo, abre a vitrine já logada.
export default function Cadastro() {
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [ddd, setDdd] = useState('')
  const [numero, setNumero] = useState('')
  const [bairro, setBairro] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [aceitou, setAceitou] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Cria a conta. O gatilho do banco grava o perfil sozinho.
  // Recebe o envio do formulário.
  // Não devolve valor.
  async function aoEnviar(evento) {
    evento.preventDefault()
    const erroLocal = validarCadastro({ nome, ddd, numero, bairro, senha, confirmacao, aceitou })

    if (erroLocal) {
      setErro(erroLocal)
      return
    }

    setEnviando(true)
    setErro('')
    const resultado = await cadastrar({
      nome,
      telefone: `${ddd}${numero}`,
      bairro,
      senha,
    })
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
          <p className="conta__olho">FAÇA PARTE DA COMUNIDADE</p>
          <h1>Crie sua conta grátis</h1>
          <p className="conta__resumo">Publique para o bairro e acompanhe seus anúncios.</p>
        </header>

        <form className="conta__formulario" onSubmit={aoEnviar} noValidate>
          {erro ? (
            <Alerta tipo="erro" titulo="Não deu para criar a conta">
              {erro}
            </Alerta>
          ) : null}

          <Campo
            id="nome"
            rotulo="Nome completo"
            valor={nome}
            onChange={setNome}
            placeholder="Seu nome completo"
            autoComplete="name"
            maxLength={40}
          />

          <div className="campo">
            <span className="campo__rotulo">Telefone com DDD</span>
            <div className="campo__telefone">
              <Campo
                id="ddd"
                rotulo="DDD"
                className="campo--ddd"
                tipo="tel"
                valor={ddd}
                onChange={setDdd}
                placeholder="(81)"
                autoComplete="tel-area-code"
                inputMode="numeric"
                maxLength={4}
              />
              <Campo
                id="numero"
                rotulo="Número"
                className="campo--numero"
                tipo="tel"
                valor={numero}
                onChange={setNumero}
                placeholder="90000-0000"
                autoComplete="tel-local"
                inputMode="numeric"
                maxLength={11}
              />
            </div>
            <p className="campo__ajuda">Você vai usar este telefone para entrar.</p>
          </div>

          <Campo
            id="bairro"
            rotulo="Bairro"
            valor={bairro}
            onChange={setBairro}
            placeholder="Seu bairro"
            ajuda="O bairro aparece no seu perfil e ajuda a vizinhança a te encontrar."
            maxLength={60}
          />

          <CampoSenha
            id="senha"
            rotulo="Senha"
            valor={senha}
            onChange={setSenha}
            placeholder="Crie uma senha"
            ajuda="Pelo menos 8 caracteres, com letras e números."
            autoComplete="new-password"
          />

          <CampoSenha
            id="confirmacao"
            rotulo="Confirmar senha"
            valor={confirmacao}
            onChange={setConfirmacao}
            placeholder="Repita a senha"
            autoComplete="new-password"
          />

          <aside className="conta__responsabilidade">
            <p>
              Este é um espaço comunitário do Instituto Social e Ambiental do Cabo. Os anúncios são de
              responsabilidade exclusiva de quem publica.
            </p>
          </aside>

          <div className="conta__aceite">
            <input
              id="termos"
              type="checkbox"
              checked={aceitou}
              onChange={(evento) => setAceitou(evento.target.checked)}
            />
            <label htmlFor="termos">
              Li e aceito os <Link to="/termos">Termos de uso</Link> e a <Link to="/privacidade">Política de privacidade</Link>.
            </label>
          </div>

          {aceitou ? null : (
            <Alerta tipo="atencao" titulo="Aceite os termos para continuar">
              Marque a caixa acima para liberar o botão Criar conta.
            </Alerta>
          )}

          <Botao
            tipo="primario"
            icone
            className="botao--largo"
            type="submit"
            desabilitado={!aceitou || enviando}
          >
            {enviando ? 'Criando conta…' : 'Criar conta'}
          </Botao>

          <p className="conta__troca">
            Já tem conta? <Link to="/entrar">Entrar</Link>
          </p>
        </form>
      </main>
    </CascaPagina>
  )
}
