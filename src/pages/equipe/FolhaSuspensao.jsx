import { useEffect, useRef, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import { erroDaSuspensao, LIMITE_MOTIVO_SUSPENSAO, MOTIVOS_DE_SUSPENSAO, PRAZOS_DE_SUSPENSAO } from '../../utils/contas.js'

// Folha "Suspender conta" (RF37, RN10).
// A equipe escolhe o prazo e escreve o motivo, que a pessoa vai ler no app.
// Recebe o nome da conta, se está salvando, o erro do banco, a confirmação e o cancelar.
// Devolve a folha. O foco vai para o título quando ela abre.
export default function FolhaSuspensao({ nome, enviando, erroServidor, onConfirmar, onCancelar }) {
  const [dias, setDias] = useState(7)
  const [motivo, setMotivo] = useState('')
  const [tentou, setTentou] = useState(false)
  const tituloRef = useRef(null)
  const erro = tentou ? erroDaSuspensao({ dias, motivo }) : ''

  useEffect(() => {
    tituloRef.current?.focus()
  }, [])

  // Confere e manda a suspensão para a página.
  // Recebe o envio do formulário.
  // Não devolve valor.
  function aoEnviar(evento) {
    evento.preventDefault()
    setTentou(true)

    if (erroDaSuspensao({ dias, motivo })) {
      return
    }

    onConfirmar({ dias, motivo: motivo.trim() })
  }

  return (
    <form className="folha folha--recusar" onSubmit={aoEnviar} aria-labelledby="titulo-suspensao" noValidate>
      <h2 id="titulo-suspensao" tabIndex={-1} ref={tituloRef}>Suspender {nome}</h2>
      <p>Enquanto estiver suspensa, a conta não publica nem edita anúncios. Ela ainda pode encerrar os que tem.</p>

      <fieldset className="folha__motivos">
        <legend>Por quanto tempo?</legend>
        <div className="folha__prazos">
          {PRAZOS_DE_SUSPENSAO.map((prazo) => (
            <label key={prazo.rotulo} className={dias === prazo.dias ? 'folha__motivo folha__motivo--marcado' : 'folha__motivo'}>
              <input type="radio" name="prazo" checked={dias === prazo.dias} onChange={() => setDias(prazo.dias)} />
              {prazo.rotulo}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="campo">
        <label htmlFor="motivo-suspensao">Motivo (a pessoa vai ler)</label>
        <div className="folha__atalhos">
          {MOTIVOS_DE_SUSPENSAO.map((item) => (
            <button key={item} type="button" className="folha__atalho" onClick={() => setMotivo(item)}>
              {item}
            </button>
          ))}
        </div>
        <textarea
          id="motivo-suspensao"
          rows={3}
          maxLength={LIMITE_MOTIVO_SUSPENSAO}
          value={motivo}
          placeholder="Toque num motivo pronto ou escreva aqui."
          onChange={(evento) => setMotivo(evento.target.value)}
        />
        <p className="campo__ajuda">{motivo.length} / {LIMITE_MOTIVO_SUSPENSAO}</p>
      </div>

      {erro ? <p className="folha__erro" role="alert">{erro}</p> : null}

      {erroServidor ? (
        <Alerta tipo="erro" titulo="A suspensão não foi salva">{erroServidor}</Alerta>
      ) : null}

      <div className="folha__acoes">
        <Botao tipo="cancelar" onClick={onCancelar} desabilitado={enviando}>Cancelar</Botao>
        <Botao tipo="perigo" type="submit" desabilitado={enviando}>{enviando ? 'Salvando…' : 'Suspender conta'}</Botao>
      </div>
    </form>
  )
}
