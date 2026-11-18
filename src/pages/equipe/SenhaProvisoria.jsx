import { useEffect, useRef, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import { gerarSenhaProvisoria } from '../../services/usuarios.js'
import { linkDaSenhaProvisoria } from '../../utils/contas.js'
import { mascararWhatsapp } from '../../utils/rascunhoAnuncio.js'

// =============================================================================
// SENHA PROVISÓRIA (D25, camada 2) · botão e folha dentro do card da conta
//
// Para quando a pessoa perdeu a senha E o código de recuperação:
//   1. ela manda um WhatsApp para o ISAC (a mensagem vem do número da conta);
//   2. a equipe toca em "Gerar senha provisória", confere o número e confirma;
//   3. a senha aparece UMA vez: a equipe copia ou manda direto pelo WhatsApp.
//
// Segurança:
//   • a senha vive só na memória desta tela: nada de localStorage, URL ou console;
//   • ao concluir ou sair da tela, ela some e não dá para ver de novo (gerar outra troca a senha);
//   • quem pode gerar é decidido pelo banco e pela Edge Function: este botão só esconde o que a equipe não pode usar.
// =============================================================================

// A folha com a confirmação, que vira a folha com a senha depois de gerada.
// Recebe a conta, se está gerando, o erro, a senha (quando já gerada) e as ações.
// Devolve a folha. O foco vai para o título quando ela abre.
function FolhaDaSenha({ conta, gerando, erro, resultado, onGerar, onConcluir, onCancelar }) {
  const [conferiu, setConferiu] = useState(false)
  const [copiou, setCopiou] = useState(false)
  const [erroAoCopiar, setErroAoCopiar] = useState(false)
  const tituloRef = useRef(null)
  const numero = mascararWhatsapp(conta.telefone)

  // O foco vai para o título quando a folha abre e de novo quando a senha aparece.
  useEffect(() => {
    tituloRef.current?.focus()
  }, [resultado])

  // Copia a senha para a área de transferência.
  // Não recebe argumentos. Não devolve valor. Se o aparelho não deixar, pede para anotar.
  async function copiar() {
    try {
      await navigator.clipboard.writeText(resultado.senha)
      setCopiou(true)
      setErroAoCopiar(false)
    } catch {
      setCopiou(false)
      setErroAoCopiar(true)
    }
  }

  if (resultado) {
    const linkWhatsapp = linkDaSenhaProvisoria(conta.telefone, conta.nome, resultado.senha)

    return (
      <section className="folha senha-provisoria" aria-labelledby="titulo-senha-provisoria">
        <h2 id="titulo-senha-provisoria" tabIndex={-1} ref={tituloRef}>Senha de {conta.nome}</h2>
        <p>Mande esta senha para a pessoa pelo WhatsApp. O código de recuperação antigo dela deixou de valer.</p>

        <p className="senha-provisoria__valor" data-testid="senha-provisoria">
          {resultado.senha}
        </p>

        <div className="folha__acoes">
          <Botao tipo="secundario" type="button" onClick={copiar}>
            {copiou ? 'Senha copiada ✓' : 'Copiar senha'}
          </Botao>
          {linkWhatsapp ? (
            <a className="botao botao--destaque" href={linkWhatsapp} target="_blank" rel="noopener noreferrer">
              Mandar pelo WhatsApp
            </a>
          ) : null}
        </div>

        {erroAoCopiar ? (
          <p className="folha__erro" role="status">Não deu para copiar. Anote a senha no papel.</p>
        ) : null}

        {resultado.aviso ? <Alerta tipo="atencao" titulo="Atenção">{resultado.aviso}</Alerta> : null}

        <Alerta tipo="atencao" titulo="Esta senha só aparece agora">
          Se você fechar esta caixa, não dá para ver de novo. Se precisar, gere outra: a anterior deixa de valer.
        </Alerta>

        <div className="folha__acoes">
          <Botao tipo="destaque" type="button" onClick={onConcluir}>Concluir</Botao>
        </div>
      </section>
    )
  }

  return (
    <form
      className="folha senha-provisoria"
      aria-labelledby="titulo-senha-provisoria"
      onSubmit={(evento) => {
        evento.preventDefault()
        onGerar()
      }}
    >
      <h2 id="titulo-senha-provisoria" tabIndex={-1} ref={tituloRef}>Gerar senha provisória para {conta.nome}</h2>
      <p>
        Use só quando a pessoa perdeu a senha e o código de recuperação. A senha atual dela deixa de funcionar e o
        código de recuperação antigo é apagado.
      </p>

      <label className="folha__motivo">
        <input type="checkbox" checked={conferiu} onChange={(evento) => setConferiu(evento.target.checked)} />
        <span>Conferi que a mensagem pedindo a senha veio do WhatsApp desta conta ({numero || 'sem telefone'}).</span>
      </label>

      {erro ? <Alerta tipo="erro" titulo="A senha não foi gerada">{erro}</Alerta> : null}

      <div className="folha__acoes">
        <Botao tipo="cancelar" type="button" onClick={onCancelar} desabilitado={gerando}>Cancelar</Botao>
        <Botao tipo="destaque" type="submit" desabilitado={!conferiu || gerando}>
          {gerando ? 'Gerando…' : 'Gerar senha provisória'}
        </Botao>
      </div>
    </form>
  )
}

// O botão "Gerar senha provisória" do card da conta, com a folha que abre embaixo.
// Recebe a conta ({ id, nome, telefone, papel }).
// Devolve o botão/folha, ou nada para quem é da equipe (o banco também barra).
export default function SenhaProvisoria({ conta }) {
  const [aberta, setAberta] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState(null)

  // Pede a senha ao servidor. Mostra a senha ou o erro.
  // Não recebe argumentos. Não devolve valor.
  async function gerar() {
    setGerando(true)
    setErro('')
    const resposta = await gerarSenhaProvisoria(conta.id)
    setGerando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setResultado({ senha: resposta.senha, aviso: resposta.aviso })
  }

  // Fecha tudo e apaga a senha da memória da tela.
  // Não recebe argumentos. Não devolve valor.
  function fechar() {
    setAberta(false)
    setErro('')
    setResultado(null)
  }

  if (conta.papel === 'moderador') {
    return null
  }

  if (!aberta) {
    return (
      <div className="analise__decisoes">
        <Botao tipo="secundario" type="button" onClick={() => setAberta(true)} rotuloAcessivel="Gerar senha provisória">Gerar senha</Botao>
      </div>
    )
  }

  return (
    <FolhaDaSenha
      conta={conta}
      gerando={gerando}
      erro={erro}
      resultado={resultado}
      onGerar={gerar}
      onConcluir={fechar}
      onCancelar={fechar}
    />
  )
}
