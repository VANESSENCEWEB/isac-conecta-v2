import { useEffect, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CodigoDeRecuperacao from '../../components/CodigoDeRecuperacao.jsx'
import { gerarCodigoDeRecuperacao, temCodigoDeRecuperacao } from '../../services/auth.js'

// Bloco do Meus dados para gerar o código de recuperação da senha.
// Não recebe propriedades.
// Devolve o bloco: o botão "Gerar" (ou "Gerar outro") e, depois de gerar, o código para anotar.
export default function CodigoNoPerfil() {
  // null = ainda não sabemos; true/false = a conta tem (ou não) um código.
  const [temCodigo, setTemCodigo] = useState(null)
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const [gerando, setGerando] = useState(false)

  // Ao abrir, pergunta ao banco se a conta já tem um código (só sim ou não).
  useEffect(() => {
    let viva = true

    temCodigoDeRecuperacao().then((resposta) => {
      if (viva) {
        setTemCodigo(resposta)
      }
    })

    return () => {
      viva = false
    }
  }, [])

  // Pede um código novo ao banco e mostra na tela.
  // Não recebe argumentos.
  // Não devolve valor. O código antigo (se houver) para de valer.
  async function gerar() {
    setGerando(true)
    setErro('')
    const resposta = await gerarCodigoDeRecuperacao()
    setGerando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setCodigo(resposta.codigo)
    setTemCodigo(true)
  }

  const textoDoBotao = temCodigo ? 'Gerar outro código' : 'Gerar meu código'

  return (
    <section className="perfil-bloco" aria-labelledby="titulo-codigo">
      <h2 id="titulo-codigo">Código de recuperação</h2>
      <p>
        Se você esquecer a senha, o código de recuperação deixa você criar uma senha nova sem precisar falar com
        ninguém.
        {temCodigo === false ? ' Você ainda não tem um código: gere o seu e anote.' : ''}
      </p>

      {codigo ? <CodigoDeRecuperacao codigo={codigo} /> : null}

      {erro ? (
        <Alerta tipo="erro" titulo="Não foi possível gerar o código">
          {erro}
        </Alerta>
      ) : null}

      {temCodigo && !codigo ? (
        <p>
          Você já tem um código guardado. Por segurança, ele não aparece de novo. Perdeu o código? Gere outro: o
          antigo deixa de valer na hora.
        </p>
      ) : null}

      <Botao tipo={temCodigo ? 'secundario' : 'primario'} type="button" desabilitado={gerando} onClick={gerar}>
        {gerando ? 'Gerando…' : textoDoBotao}
      </Botao>
    </section>
  )
}
