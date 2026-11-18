import Botao from '../../components/Botao.jsx'
import Alerta from '../../components/Alerta.jsx'
import { nomeDaCategoria, textoDoPreco } from '../../utils/rascunhoAnuncio.js'
import { AvisoResponsabilidade } from './AvisosPublicar.jsx'
import PassosPublicar from './PassosPublicar.jsx'

// Quarto passo: a caixa de responsabilidade é obrigatória para enviar.
// Recebe os rascunhos, se a caixa está marcada, a mudança da caixa,
// se está enviando, o erro, o voltar e o confirmar.
// Devolve o resumo, a caixa e o botão. Sem a caixa, o botão fica desabilitado.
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

      <ul className="publicar__resumo">
        {rascunhos.map((rascunho) => (
          <li key={rascunho.chave}>
            <strong>{rascunho.titulo}</strong>
            <span>
              {nomeDaCategoria(rascunho.categoria)}
              {' · '}
              {textoDoPreco(rascunho.precoTexto, rascunho.tipoPreco)}
              {rascunho.bairro ? ` · ${rascunho.bairro}` : ''}
            </span>
          </li>
        ))}
      </ul>

      <AvisoResponsabilidade />

      <div className="publicar__aceite">
        <input
          id="aceite-responsabilidade"
          type="checkbox"
          checked={aceitou}
          onChange={(evento) => onAceitar(evento.target.checked)}
        />
        <label htmlFor="aceite-responsabilidade">Li e aceito: o anúncio é de minha responsabilidade</label>
      </div>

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
