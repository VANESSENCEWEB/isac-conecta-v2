import { useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import { CampoSenha } from '../../components/Campo.jsx'
import { trocarSenha } from '../../services/perfil.js'
import { regrasDaSenha } from '../../utils/validarCadastro.js'

const REGRAS = [
  { id: 'caracteres', texto: '8 caracteres' },
  { id: 'letra', texto: 'uma letra' },
  { id: 'numero', texto: 'um número' },
]

// Aba "Trocar senha": a senha nova duas vezes, com a lista do que já está certo.
// Não recebe propriedades.
// Devolve o formulário.
export default function AbaSenha() {
  const [nova, setNova] = useState('')
  const [repeticao, setRepeticao] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [resultado, setResultado] = useState({ erro: '', ok: false })
  const regras = regrasDaSenha(nova)

  // Troca a senha e limpa os campos.
  // Recebe o envio do formulário.
  // Não devolve valor.
  async function aoSalvar(evento) {
    evento.preventDefault()
    setSalvando(true)
    const resposta = await trocarSenha(nova, repeticao)
    setSalvando(false)
    setResultado({ erro: resposta.erro, ok: !resposta.erro })

    if (!resposta.erro) {
      setNova('')
      setRepeticao('')
    }
  }

  return (
    <section className="perfil-bloco" aria-labelledby="titulo-senha">
      <h2 id="titulo-senha">Trocar senha</h2>
      <form className="perfil-formulario" onSubmit={aoSalvar} noValidate>
        <CampoSenha
          id="senha-nova"
          rotulo="Senha nova"
          valor={nova}
          autoComplete="new-password"
          onChange={(valor) => { setNova(valor); setResultado({ erro: '', ok: false }) }}
          extra={(
            <ul className="conta__regras" aria-live="polite">
              {REGRAS.map((item) => (
                <li key={item.id} className={regras[item.id] ? 'conta__regra conta__regra--ok' : 'conta__regra'}>
                  {regras[item.id] ? `✓ ${item.texto}` : item.texto}
                </li>
              ))}
            </ul>
          )}
        />
        <CampoSenha
          id="senha-repeticao"
          rotulo="Repita a senha nova"
          valor={repeticao}
          autoComplete="new-password"
          onChange={(valor) => { setRepeticao(valor); setResultado({ erro: '', ok: false }) }}
          erro={repeticao && repeticao !== nova ? 'As senhas não são iguais.' : ''}
        />
        {resultado.erro ? <Alerta tipo="erro" titulo="A senha não foi trocada">{resultado.erro}</Alerta> : null}
        {resultado.ok ? <Alerta tipo="informacao" titulo="Senha trocada">Use a senha nova da próxima vez que entrar.</Alerta> : null}
        <Botao tipo="primario" type="submit" desabilitado={salvando || !regras.valida || nova !== repeticao}>
          {salvando ? 'Trocando…' : 'Trocar senha'}
        </Botao>
      </form>
    </section>
  )
}
