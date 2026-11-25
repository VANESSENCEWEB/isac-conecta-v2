import Botao from '../../components/Botao.jsx'
import Alerta from '../../components/Alerta.jsx'
import PassosPublicar from './PassosPublicar.jsx'
import PreviaDoAnuncio from './PreviaDoAnuncio.jsx'

// Quarto passo: a prévia de cada anúncio e a declaração obrigatória para enviar.
// Recebe os rascunhos, se a caixa está marcada, a mudança da caixa,
// se está enviando, o erro, o voltar e o confirmar.
// Devolve as prévias, a declaração e o botão. Sem marcar a declaração, o botão fica desabilitado.
// Os links abrem em outra aba, para a pessoa não perder o que já montou aqui.
export default function ConfirmacaoPublicar({
  rascunhos,
  aceitou,
  onAceitar,
  enviando,
  erro,
  onVoltar,
  onConfirmar,
}) {
  return (
    <section className="publicar__bloco">
      <PassosPublicar atual="confirmacao" titulo="Confirmar envio" onVoltar={onVoltar} />

      <header className="publicar__intro">
        <h1>Antes de enviar</h1>
        <p>
          {rascunhos.length === 1
            ? 'Este anúncio vai para a moderação. Ele só aparece na vitrine depois que a equipe aprovar.'
            : `Estes ${rascunhos.length} anúncios vão para a moderação. Eles só aparecem na vitrine depois que a equipe aprovar.`}
        </p>
      </header>

      <div className="publicar__previas">
        {rascunhos.map((rascunho) => (
          <PreviaDoAnuncio key={rascunho.chave} rascunho={rascunho} />
        ))}
      </div>

      <section className="publicar__declaracao" aria-labelledby="titulo-declaracao">
        <h2 id="titulo-declaracao">Sua declaração</h2>
        <p>
          O ISAC só disponibiliza o espaço. Quem anuncia responde pela veracidade das informações, pela existência
          do produto ou serviço e pela legalidade da oferta.
        </p>

        <div className="publicar__aceite">
          <input
            id="aceite-responsabilidade"
            type="checkbox"
            checked={aceitou}
            onChange={(evento) => onAceitar(evento.target.checked)}
          />
          <label htmlFor="aceite-responsabilidade">
            Li e aceito os{' '}
            <a href="/termos" target="_blank" rel="noopener noreferrer">
              Termos de uso
            </a>{' '}
            e a{' '}
            <a href="/privacidade" target="_blank" rel="noopener noreferrer">
              Política de privacidade
            </a>
            . Declaro que as informações {rascunhos.length === 1 ? 'deste anúncio são verdadeiras' : 'destes anúncios são verdadeiras'}{' '}
            e que {rascunhos.length === 1 ? 'ele não está' : 'eles não estão'} na lista do{' '}
            <a href="/termos" target="_blank" rel="noopener noreferrer">
              que é proibido anunciar
            </a>
            .
          </label>
        </div>
      </section>

      {erro ? (
        <Alerta tipo="erro" titulo="Não foi possível enviar">
          {erro}
        </Alerta>
      ) : null}

      <div className="publicar__acao">
        <Botao
          tipo="primario"
          icone
          className="botao--largo"
          desabilitado={!aceitou || enviando}
          onClick={onConfirmar}
        >
          {enviando ? 'Enviando…' : 'Enviar para a moderação'}
        </Botao>
        <Botao tipo="secundario" className="botao--largo" desabilitado={enviando} onClick={onVoltar}>
          Voltar
        </Botao>
      </div>
    </section>
  )
}
