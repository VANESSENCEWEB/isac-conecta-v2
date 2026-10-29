import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Botao from '../components/Botao.jsx'
import { Campo, CampoSenha } from '../components/Campo.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { IconeEscudo } from '../components/Icones.jsx'
import MapaDoBairro from '../components/entrar/MapaDoBairro.jsx'
import { entrar } from '../services/auth.js'
import { digitosDoTelefone, erroDoTelefone, mascararTelefone } from '../utils/validarCadastro.js'
import './Conta.css'
import { destinoSeguro, linkComVolta } from '../utils/destinoSeguro.js'
import { textosDoEntrar } from '../utils/textosEntrar.js'

// Tela para entrar com o telefone e a senha.
// Não recebe propriedades.
// Devolve o formulário. Se der certo, abre a vitrine.
export default function Entrar() {
  const navigate = useNavigate()
  // Quem veio de um convite volta para ele depois de entrar (só caminhos do próprio site).
  const [parametros] = useSearchParams()
  const voltar = destinoSeguro(parametros.get('voltar'))
  // O título muda conforme o motivo de entrar (convite, publicar, comércio...).
  const textos = textosDoEntrar(voltar)
  const [telefone, setTelefone] = useState('')
  const [senha, setSenha] = useState('')
  const [tocados, setTocados] = useState({})
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [erroServidor, setErroServidor] = useState('')
  const [lembrete, setLembrete] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const erroTelefoneCampo = erroDoTelefone(telefone)
  const podeEntrar = erroTelefoneCampo === '' && senha.length > 0

  // Marca que a pessoa já saiu daquele campo.
  // Recebe o nome do campo.
  // Não devolve valor.
  function marcarTocado(campo) {
    setTocados((atual) => ({ ...atual, [campo]: true }))
  }

  // Decide se o erro daquele campo já pode ser lido.
  // Recebe o nome do campo.
  // Devolve true depois que a pessoa saiu dele ou tentou enviar.
  function mostrarErro(campo) {
    return Boolean(tocados[campo] || tentouEnviar)
  }

  // Manda o telefone e a senha para o serviço de login.
  // Recebe o envio do formulário.
  // Não devolve valor. A sessão muda sozinha quando o login funciona.
  async function aoEnviar(evento) {
    evento.preventDefault()
    setTentouEnviar(true)

    if (erroDoTelefone(telefone) || !senha) {
      return
    }

    setEnviando(true)
    setErroServidor('')
    const resultado = await entrar({
      telefone: digitosDoTelefone(telefone),
      senha,
    })
    setEnviando(false)

    if (resultado.erro) {
      setErroServidor(resultado.erro)
      return
    }

    navigate(voltar)
  }

  const erroTelefone = mostrarErro('telefone') ? erroTelefoneCampo : ''
  const erroSenha = mostrarErro('senha') && !senha ? 'Digite a senha.' : ''

  return (
    <CascaPagina>
      {/* "conta--entrar": no computador vira duas colunas (título + login | animação). */}
      <main className="conta conta--entrar">
        <div className="conta__coluna">
          <header className="conta__faixa">
            <p className="conta__olho">{textos.olho}</p>
            <h1>
              {textos.antes}
              <span className="conta__destaque">{textos.destaque}</span>
              {textos.depois}
            </h1>
            <p className="conta__resumo">{textos.resumo}</p>
          </header>

          <form className="conta__formulario" onSubmit={aoEnviar} noValidate>
            {erroServidor ? (
              <Alerta tipo="erro" titulo="Não deu para entrar">
                {erroServidor}
              </Alerta>
            ) : null}

            <Campo
              id="telefone"
              rotulo="Telefone com DDD"
              tipo="tel"
              valor={telefone}
              onChange={(valor) => {
                setTelefone(mascararTelefone(valor))
                setErroServidor('')
              }}
              onBlur={() => marcarTocado('telefone')}
              placeholder="(81) 9 9999-9999"
              ajuda="Use o telefone cadastrado na sua conta."
              autoComplete="tel"
              inputMode="numeric"
              erro={erroTelefone}
            />

            <CampoSenha
              id="senha"
              rotulo="Senha"
              valor={senha}
              onChange={(valor) => {
                setSenha(valor)
                setErroServidor('')
              }}
              onBlur={() => marcarTocado('senha')}
              placeholder="Sua senha"
              autoComplete="current-password"
              erro={erroSenha}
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

            <Botao tipo="primario" icone className="botao--largo" type="submit" desabilitado={!podeEntrar || enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </Botao>

            <p className="conta__troca">
              Ainda não tem conta? <Link to={linkComVolta('/cadastro', voltar)}>Criar conta grátis</Link>
            </p>

            <aside className="conta__nota">
              <IconeEscudo />
              <p>
                <strong>Proteja sua conta</strong>
                Não compartilhe sua senha com ninguém, nem com a equipe do ISAC.
              </p>
            </aside>
          </form>
        </div>

        {/* Animação do grupo virando classificados (só aparece no computador). */}
        <div className="conta__mapa">
          <MapaDoBairro />
        </div>
      </main>
    </CascaPagina>
  )
}
