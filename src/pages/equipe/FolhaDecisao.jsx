import { useEffect, useRef, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import { erroDaDecisao, LIMITE_MENSAGEM, modeloDoMotivo, MOTIVOS, TEXTOS_DA_ACAO } from '../../utils/decisaoModeracao.js'

// Tipo do botão de confirmar em cada ação: a ação é terracota; recusar é vermelho,
// porque barra o anúncio. O Cancelar é sempre branco (tipo "cancelar").
const BOTAO_DA_ACAO = { aprovar: 'destaque', ajuste: 'destaque', recusar: 'perigo', retirar: 'perigo' }

// Folha "Motivo da decisão" (RF33).
// Aprovar só confirma. Pedir ajuste e Recusar pedem o motivo da lista e uma mensagem,
// que quem anunciou vai ler em Meus anúncios.
// Recebe a ação, se está enviando, o erro do banco, a confirmação e o cancelar.
// Devolve a folha. O foco vai para o título quando ela abre (leitor de tela e teclado).
export default function FolhaDecisao({ acao, enviando, erroServidor, onConfirmar, onCancelar }) {
  const [motivo, setMotivo] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [tentou, setTentou] = useState(false)
  const tituloRef = useRef(null)
  const textos = TEXTOS_DA_ACAO[acao]
  const motivos = MOTIVOS[acao] || []
  const erro = tentou ? erroDaDecisao({ acao, motivo, mensagem }) : ''

  useEffect(() => {
    tituloRef.current?.focus()
  }, [acao])

  // Escolhe o motivo e já escreve a mensagem pronta daquele motivo.
  // Se a pessoa da equipe já tinha mudado a mensagem, não apaga o que ela escreveu.
  // Recebe o motivo.
  // Não devolve valor.
  function escolherMotivo(proximo) {
    const mensagemEraModelo = !mensagem.trim() || mensagem === modeloDoMotivo(motivo)
    setMotivo(proximo)

    if (mensagemEraModelo) {
      setMensagem(modeloDoMotivo(proximo))
    }
  }

  const modelo = modeloDoMotivo(motivo)
  const editouOModelo = Boolean(modelo) && mensagem !== modelo

  // Confere e manda a decisão para a página.
  // Recebe o envio do formulário.
  // Não devolve valor.
  function aoEnviar(evento) {
    evento.preventDefault()
    setTentou(true)

    if (erroDaDecisao({ acao, motivo, mensagem })) {
      return
    }

    onConfirmar({ acao, motivo, mensagem: mensagem.trim() })
  }

  return (
    <form className={`folha folha--${acao === 'retirar' ? 'recusar' : acao}`} onSubmit={aoEnviar} aria-labelledby="titulo-folha" noValidate>
      <h2 id="titulo-folha" tabIndex={-1} ref={tituloRef}>{textos.titulo}</h2>

      {acao === 'aprovar' ? (
        <p>O anúncio vai para a vitrine agora, e quem anunciou vê o status "Ativo".</p>
      ) : (
        <>
          <fieldset className="folha__motivos">
            <legend>Motivo</legend>
            {motivos.map((item) => (
              <label key={item} className={motivo === item ? 'folha__motivo folha__motivo--marcado' : 'folha__motivo'}>
                <input
                  type="radio"
                  name="motivo"
                  value={item}
                  checked={motivo === item}
                  onChange={() => escolherMotivo(item)}
                />
                {item}
              </label>
            ))}
          </fieldset>

          <div className="campo">
            <label htmlFor="mensagem-decisao">Mensagem para quem anunciou</label>
            <textarea
              id="mensagem-decisao"
              value={mensagem}
              maxLength={LIMITE_MENSAGEM}
              rows={5}
              placeholder={acao === 'ajuste' ? 'Ex.: Coloque o bairro onde você entrega e o preço.' : 'Ex.: Venda de remédio com receita não é permitida.'}
              onChange={(evento) => setMensagem(evento.target.value)}
            />
            <p className="campo__ajuda">
              {modelo && !editouOModelo ? 'Mensagem pronta para este motivo. Você pode editar. · ' : ''}
              {mensagem.length} / {LIMITE_MENSAGEM} · A pessoa vai ler esta mensagem.
            </p>
            {editouOModelo ? (
              <Botao tipo="secundario" className="botao--largo" onClick={() => setMensagem(modelo)}>
                Voltar para a mensagem pronta
              </Botao>
            ) : null}
          </div>
        </>
      )}

      {erro ? <p className="folha__erro" role="alert">{erro}</p> : null}

      {erroServidor ? (
        <Alerta tipo="erro" titulo="A decisão não foi salva">
          {erroServidor}
        </Alerta>
      ) : null}

      <div className="folha__acoes">
        <Botao tipo="cancelar" onClick={onCancelar} desabilitado={enviando}>Cancelar</Botao>
        <Botao tipo={BOTAO_DA_ACAO[acao]} type="submit" desabilitado={enviando}>
          {enviando ? 'Salvando…' : textos.botao}
        </Botao>
      </div>
    </form>
  )
}
