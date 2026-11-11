import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Botao from '../components/Botao.jsx'
import { Campo, CampoSenha } from '../components/Campo.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import CodigoDeRecuperacao from '../components/CodigoDeRecuperacao.jsx'
import { IconeCadeado, IconeEscudo } from '../components/Icones.jsx'
import { CONTATO_ISAC } from '../dados/contatoIsac.js'
import { recuperarSenha } from '../services/auth.js'
import { codigoCompleto, erroDoCodigo, mascararCodigo } from '../utils/codigoRecuperacao.js'
import { destinoSeguro, linkComVolta } from '../utils/destinoSeguro.js'
import {
  digitosDoTelefone,
  erroDaConfirmacao,
  erroDoTelefone,
  mascararTelefone,
  regrasDaSenha,
  senhasIguais,
} from '../utils/validarCadastro.js'
import PainelConta from './conta/PainelConta.jsx'
import { ITENS_ANOTAR_CODIGO, ITENS_RECUPERAR_SENHA } from './conta/itensDosPaineis.js'
import './Conta.css'

const ITENS_SENHA = [
  { id: 'caracteres', texto: '8 caracteres' },
  { id: 'letra', texto: 'uma letra' },
  { id: 'numero', texto: 'um número' },
]

// Lista ao vivo do que a senha nova já cumpre.
// Recebe a senha digitada.
// Devolve os três itens, cinza ou verdes.
function ChecklistSenha({ senha }) {
  const regras = regrasDaSenha(senha)

  return (
    <ul className="conta__regras" aria-live="polite">
      {ITENS_SENHA.map((item) => (
        <li key={item.id} className={regras[item.id] ? 'conta__regra conta__regra--ok' : 'conta__regra'}>
          {regras[item.id] ? `✓ ${item.texto}` : item.texto}
        </li>
      ))}
    </ul>
  )
}

// Monta o link do WhatsApp do ISAC para quem perdeu o código.
// Não recebe argumentos.
// Devolve o endereço, ou vazio se o ISAC ainda não configurou o WhatsApp.
function linkDoIsac() {
  if (!CONTATO_ISAC.whatsapp) {
    return ''
  }

  const mensagem = 'Olá, equipe do ISAC! Esqueci minha senha e não tenho mais o código de recuperação. Podem me ajudar?'

  return `https://wa.me/${CONTATO_ISAC.whatsapp}?text=${encodeURIComponent(mensagem)}`
}

// Tela "Esqueci minha senha": telefone + código de recuperação + senha nova.
// Não recebe propriedades.
// Devolve o formulário. Se der certo, troca o formulário pelo código NOVO (o antigo foi usado).
export default function RecuperarSenha() {
  const navigate = useNavigate()
  const [parametros] = useSearchParams()
  const voltar = destinoSeguro(parametros.get('voltar'))
  const [telefone, setTelefone] = useState('')
  const [codigo, setCodigo] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [tocados, setTocados] = useState({})
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [erroServidor, setErroServidor] = useState('')
  const [enviando, setEnviando] = useState(false)
  // Preenchido quando a senha foi trocada: é o código que vale daqui para frente.
  const [codigoNovo, setCodigoNovo] = useState('')
  const [anotou, setAnotou] = useState(false)

  const linkIsac = linkDoIsac()
  const podeEnviar =
    !erroDoTelefone(telefone) && codigoCompleto(codigo) && regrasDaSenha(senha).valida && senhasIguais(senha, confirmacao)

  // Marca que a pessoa já saiu daquele campo, para o erro poder aparecer.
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

  // Manda telefone, código e senha nova para a Edge Function conferir e trocar.
  // Recebe o envio do formulário.
  // Não devolve valor. Se der certo, mostra o código novo na tela.
  async function aoEnviar(evento) {
    evento.preventDefault()
    setTentouEnviar(true)

    if (!podeEnviar) {
      return
    }

    setEnviando(true)
    setErroServidor('')
    const resultado = await recuperarSenha({
      telefone: digitosDoTelefone(telefone),
      codigo,
      senha,
    })
    setEnviando(false)

    if (resultado.erro) {
      setErroServidor(resultado.erro)
      return
    }

    // Senha trocada. A senha digitada sai da memória da tela.
    setSenha('')
    setConfirmacao('')
    setCodigoNovo(resultado.codigoNovo)
  }

  // ---- Depois de trocar: mostra o código novo para anotar ----
  if (codigoNovo) {
    return (
      <CascaPagina>
        <main className="conta conta--duas-colunas conta--codigo">
          <div className="conta__coluna">
            <header className="conta__faixa">
              <p className="conta__olho">SENHA TROCADA</p>
              <h1>Anote o código novo</h1>
              <p className="conta__resumo">O código antigo já foi usado. Este é o que vale agora.</p>
            </header>

            <div className="conta__formulario">
              <CodigoDeRecuperacao codigo={codigoNovo} titulo="Seu novo código de recuperação" />

              <div className="conta__aceite">
                <input id="anotei" type="checkbox" checked={anotou} onChange={(evento) => setAnotou(evento.target.checked)} />
                <label htmlFor="anotei">Já anotei meu código novo em um lugar seguro.</label>
              </div>

              <Botao
                tipo="primario"
                icone
                className="botao--largo"
                desabilitado={!anotou}
                onClick={() => navigate(linkComVolta('/entrar', voltar))}
              >
                Entrar com a senha nova
              </Botao>
            </div>
          </div>

          <PainelConta
            olho="Último passo"
            titulo="Troque o código antigo pelo novo."
            itens={ITENS_ANOTAR_CODIGO}
            rodape="O código antigo já foi usado e não vale mais."
            IconeRodape={IconeCadeado}
          />
        </main>
      </CascaPagina>
    )
  }

  const erroTelefone = mostrarErro('telefone') ? erroDoTelefone(telefone) : ''
  const erroCodigo = mostrarErro('codigo') ? erroDoCodigo(codigo) : ''
  const erroSenha = mostrarErro('senha') && !regrasDaSenha(senha).valida ? 'A senha precisa ter pelo menos 8 caracteres, com letras e números.' : ''
  const erroConfirmacao = mostrarErro('confirmacao') ? erroDaConfirmacao(senha, confirmacao) : ''

  return (
    <CascaPagina>
      <main className="conta conta--duas-colunas conta--recuperar">
        <div className="conta__coluna">
          <header className="conta__faixa">
            <p className="conta__olho">RECUPERAR O ACESSO</p>
            <h1>Esqueci minha senha</h1>
            <p className="conta__resumo">Use o código de recuperação que você anotou ao criar a conta.</p>
          </header>

          <form className="conta__formulario" onSubmit={aoEnviar} noValidate>
            {erroServidor ? (
              <Alerta tipo="erro" titulo="Não deu para trocar a senha">
                {erroServidor}
              </Alerta>
            ) : null}

            {/* Telefone e código lado a lado no computador (no celular, um embaixo do outro). */}
            <div className="conta__par">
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
                autoComplete="tel"
                inputMode="numeric"
                erro={erroTelefone}
              />

              <Campo
                id="codigo"
                className="campo--codigo"
                rotulo="Código de recuperação"
                valor={codigo}
                onChange={(valor) => {
                  setCodigo(mascararCodigo(valor))
                  setErroServidor('')
                }}
                onBlur={() => marcarTocado('codigo')}
                placeholder="XXXX-XXXX-XXXX"
                ajuda="São 12 letras e números. Pode digitar com ou sem os traços."
                autoComplete="off"
                maxLength={14}
                erro={erroCodigo}
              />
            </div>

            {/* Senha nova e confirmação lado a lado no computador. */}
            <div className="conta__par">
              <CampoSenha
                id="senha"
                rotulo="Senha nova"
                valor={senha}
                onChange={(valor) => {
                  setSenha(valor)
                  setErroServidor('')
                }}
                onBlur={() => marcarTocado('senha')}
                placeholder="Crie uma senha nova"
                autoComplete="new-password"
                erro={erroSenha}
                extra={<ChecklistSenha senha={senha} />}
              />

              <CampoSenha
                id="confirmacao"
                rotulo="Repita a senha nova"
                valor={confirmacao}
                onChange={(valor) => {
                  setConfirmacao(valor)
                  setErroServidor('')
                }}
                onBlur={() => marcarTocado('confirmacao')}
                placeholder="Repita a senha"
                autoComplete="new-password"
                erro={erroConfirmacao}
              />
            </div>

            <Botao tipo="primario" icone className="botao--largo" type="submit" desabilitado={!podeEnviar || enviando}>
              {enviando ? 'Trocando…' : 'Trocar minha senha'}
            </Botao>

            <aside className="conta__nota conta__nota--lado">
              <IconeEscudo />
              <p>
                <strong>Sem o código?</strong>
                {linkIsac ? (
                  <>
                    Fale com o ISAC pelo{' '}
                    <a href={linkIsac} target="_blank" rel="noopener noreferrer">
                      WhatsApp
                    </a>
                    . Nunca passe a sua senha para ninguém.
                  </>
                ) : (
                  'Fale com a equipe do ISAC. Nunca passe a sua senha para ninguém.'
                )}
              </p>
            </aside>

            <p className="conta__troca">
              Lembrou a senha? <Link to={linkComVolta('/entrar', voltar)}>Entrar</Link>
            </p>
          </form>
        </div>

        <PainelConta
          olho="Como funciona"
          titulo="Sua conta de volta em poucos minutos."
          itens={ITENS_RECUPERAR_SENHA}
          rodape="Sem e-mail e sem SMS: só o telefone e o código."
          IconeRodape={IconeCadeado}
        />
      </main>
    </CascaPagina>
  )
}
