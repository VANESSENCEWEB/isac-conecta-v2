import { useRef, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import { Campo } from '../../components/Campo.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeAviso, IconeConversa, IconeEscudo, IconeRelogio } from '../../components/Icones.jsx'
import { confirmarTelefoneDeAlguem } from '../../services/telefone.js'
import {
  codigoDaMensagem,
  formatarCodigo,
  linkDeConfirmado,
  telefoneDoRemetente,
} from '../../utils/confirmarTelefone.js'
import { erroDoTelefone, mascararTelefone } from '../../utils/validarCadastro.js'
import './Equipe.css'

// Frase para quando o código não bate (o banco devolve false e conta 1 tentativa).
const CODIGO_ERRADO =
  'O código não bate com o que a pessoa gerou. Confira os 6 números. Depois de 5 erros, ela precisa gerar outro no app.'

// As 4 etapas do fluxo, de quem pede até quem publica. "quem" diz de quem é cada etapa;
// a etapa da equipe ("aqui") é a que esta tela resolve.
const ETAPAS = [
  { quem: 'A pessoa', titulo: 'Pede o código no app', texto: 'Ao tentar publicar, o app mostra um código de 6 números e um botão para abrir o WhatsApp.' },
  { quem: 'A pessoa', titulo: 'Manda para o ISAC', texto: 'A mensagem chega no WhatsApp do ISAC já escrita, com o código dentro.' },
  { quem: 'Equipe ISAC', titulo: 'Você confere aqui', texto: 'Copie o número de quem mandou e a mensagem, cole no formulário e confirme.', aqui: true },
  { quem: 'A pessoa', titulo: 'Já pode publicar', texto: 'A conta fica com o telefone confirmado. Avise a pessoa na mesma conversa.' },
]

// Tela da equipe: confere a mensagem que chegou no WhatsApp do ISAC (D24, etapa 3).
// Não recebe argumentos.
// Devolve a página com o formulário (número de quem mandou + código) e o passo a passo.
export default function ConfirmarWhatsapp() {
  const [telefone, setTelefone] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [tocado, setTocado] = useState({ telefone: false, mensagem: false })
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [confirmado, setConfirmado] = useState('')
  const campoTelefoneRef = useRef(null)

  const numero = telefoneDoRemetente(telefone)
  const codigo = codigoDaMensagem(mensagem)
  const erroTelefone = tocado.telefone ? erroDoTelefone(numero) : ''
  const erroCodigo =
    tocado.mensagem && !codigo ? 'Não achei um código de 6 números. Cole só o código ou a mensagem inteira.' : ''
  const pronto = !erroDoTelefone(numero) && Boolean(codigo)

  // Guarda o número colado (aceita +55) e mostra com a máscara.
  // Recebe o texto do campo. Não devolve valor.
  function aoMudarTelefone(valor) {
    setTelefone(mascararTelefone(telefoneDoRemetente(valor)))
    setErro('')
  }

  // Manda o número e o código para o banco.
  // Recebe o envio do formulário. Não devolve valor.
  async function aoEnviar(evento) {
    evento.preventDefault()
    setTocado({ telefone: true, mensagem: true })

    if (!pronto || enviando) {
      return
    }

    setEnviando(true)
    setErro('')
    setConfirmado('')

    const resposta = await confirmarTelefoneDeAlguem({ telefone: numero, codigo })
    setEnviando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    if (!resposta.confirmado) {
      setErro(CODIGO_ERRADO)
      return
    }

    // Deu certo: guarda o número para o link de aviso e limpa o formulário para a próxima.
    setConfirmado(numero)
    setTelefone('')
    setMensagem('')
    setTocado({ telefone: false, mensagem: false })
  }

  // Volta para o formulário, para conferir outra mensagem.
  // Não recebe argumentos. Não devolve valor.
  function conferirOutra() {
    setConfirmado('')
    campoTelefoneRef.current?.querySelector('input')?.focus()
  }

  const avisar = confirmado ? linkDeConfirmado(confirmado) : ''

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · WHATSAPP</p>
          <h1>Confirmar WhatsApp</h1>
          <p>
            Antes de publicar, cada pessoa precisa provar que o telefone é dela. Ela manda um código para o WhatsApp do ISAC e
            a equipe confirma aqui. Leva menos de um minuto.
          </p>
        </header>

        <ol className="etapas" aria-label="Como funciona a confirmação">
          {ETAPAS.map((etapa, indice) => (
            <li key={etapa.titulo} className={etapa.aqui ? 'etapas__item etapas__item--aqui' : 'etapas__item'}>
              <span className="etapas__numero" aria-hidden="true">{indice + 1}</span>
              <p className="etapas__quem">{etapa.quem}{etapa.aqui ? ' · você está aqui' : ''}</p>
              <h2 className="etapas__titulo">{etapa.titulo}</h2>
              <p className="etapas__texto">{etapa.texto}</p>
            </li>
          ))}
        </ol>

        <div className="confirmar-equipe">
          <section className="confirmar-equipe__cartao" aria-labelledby="titulo-conferir">
            <h2 id="titulo-conferir" className="analise__rotulo">
              Conferir uma mensagem
            </h2>

            {confirmado ? (
              <div className="confirmar-equipe__feito" role="status">
                <span className="confirmar-equipe__selo" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <p className="confirmar-equipe__feito-titulo">WhatsApp confirmado</p>
                  <p className="equipe__nota">
                    {mascararTelefone(confirmado)} já pode publicar. Avise a pessoa na mesma conversa.
                  </p>
                </div>
                <div className="confirmar-equipe__acoes">
                  {avisar ? (
                    <a className="botao botao--whatsapp" href={avisar} target="_blank" rel="noopener noreferrer">
                      <IconeConversa />
                      Avisar no WhatsApp
                    </a>
                  ) : null}
                  <Botao tipo="secundario" onClick={conferirOutra}>
                    Conferir outra
                  </Botao>
                </div>
              </div>
            ) : (
              <form className="confirmar-equipe__form" onSubmit={aoEnviar} noValidate>
                <div ref={campoTelefoneRef}>
                  <Campo
                    id="telefone-remetente"
                    rotulo="Número de quem mandou"
                    tipo="tel"
                    valor={telefone}
                    onChange={aoMudarTelefone}
                    onBlur={() => setTocado((atual) => ({ ...atual, telefone: true }))}
                    placeholder="(81) 9 9999-9999"
                    ajuda="Copie do topo da conversa no WhatsApp. Pode colar com +55."
                    inputMode="tel"
                    autoComplete="off"
                    erro={erroTelefone}
                  />
                </div>

                <div className={erroCodigo ? 'campo campo--invalido' : 'campo'}>
                  <label htmlFor="mensagem-recebida">Código ou mensagem</label>
                  <textarea
                    id="mensagem-recebida"
                    className="confirmar-equipe__mensagem"
                    rows={3}
                    maxLength={400}
                    value={mensagem}
                    placeholder="Olá, ISAC! Quero confirmar meu WhatsApp… Meu código é 482913."
                    aria-invalid={erroCodigo ? 'true' : undefined}
                    aria-describedby="mensagem-ajuda"
                    onBlur={() => setTocado((atual) => ({ ...atual, mensagem: true }))}
                    onChange={(evento) => {
                      setMensagem(evento.target.value)
                      setErro('')
                    }}
                  />
                  {erroCodigo ? <p className="campo__erro">{erroCodigo}</p> : null}
                  <p className="campo__ajuda" id="mensagem-ajuda">
                    {codigo ? (
                      <>
                        Código encontrado:{' '}
                        <strong className="confirmar-equipe__codigo">{formatarCodigo(codigo)}</strong>
                      </>
                    ) : (
                      'Cole a mensagem inteira: o app acha o código sozinho.'
                    )}
                  </p>
                </div>

                {erro ? (
                  <Alerta tipo="erro" titulo="Não confirmou">
                    {erro}
                  </Alerta>
                ) : null}

                <Botao tipo="destaque" type="submit" desabilitado={enviando}>
                  {enviando ? 'Conferindo…' : 'Confirmar telefone'}
                </Botao>
              </form>
            )}
          </section>

          <aside className="confirmar-equipe__ajuda" aria-labelledby="titulo-como">
            <h2 id="titulo-como" className="analise__rotulo">
              Antes de confirmar
            </h2>
            <div className="dica">
              <IconeEscudo />
              <p>
                <strong>Use o número da conversa</strong>
                Copie do topo do WhatsApp, não um número escrito dentro da mensagem. É ele que prova que o telefone é da pessoa.
              </p>
            </div>
            <div className="dica">
              <IconeRelogio />
              <p>
                <strong>O código vale 24 horas</strong>
                Depois de 5 tentativas erradas, a pessoa precisa gerar outro código no app.
              </p>
            </div>
            <div className="dica dica--atencao">
              <IconeAviso />
              <p>
                <strong>Não bate?</strong>
                Peça para ela conferir os 6 números ou gerar um código novo. Nunca confirme sem o código.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </CascaPagina>
  )
}
