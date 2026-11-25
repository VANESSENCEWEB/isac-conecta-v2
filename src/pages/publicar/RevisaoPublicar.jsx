import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import { errosDoRascunho, resumoDaRevisao, rascunhosProntos } from '../../utils/rascunhoAnuncio.js'
import CardRevisao from './CardRevisao.jsx'
import PassosPublicar from './PassosPublicar.jsx'
import FalaDaIA from './FalaDaIA.jsx'

// Conta quantos cards compartilham cada grupo da IA.
// Recebe os rascunhos.
// Devolve um Map do grupo para a quantidade.
function contarGrupos(rascunhos) {
  const grupos = new Map()

  for (const rascunho of rascunhos) {
    if (!rascunho.grupo) {
      continue
    }
    grupos.set(rascunho.grupo, (grupos.get(rascunho.grupo) || 0) + 1)
  }

  return grupos
}

// Texto do botão que segue para a confirmação.
// Recebe quantos cards ainda estão na lista.
// Devolve a frase do botão.
function textoDoContinuar(total) {
  if (total === 0) {
    return 'Nenhum anúncio para enviar'
  }

  if (total === 1) {
    return 'Continuar com 1 anúncio'
  }

  return `Continuar com ${total} anúncios`
}

// Frase do selo de quantidade, no singular ou no plural.
// Recebe o número e as duas palavras.
// Devolve a frase pronta.
function fraseDeContagem(numero, um, varios) {
  if (numero === 1) {
    return `1 ${um}`
  }
  return `${numero.toLocaleString('pt-BR')} ${varios}`
}

// Terceiro passo: a pessoa corrige ou descarta cada card antes de confirmar.
// Recebe os rascunhos, a fonte da análise (ia ou local), a mudança, o descarte,
// o erro, o voltar e o continuar.
// Devolve a lista de cards e o botão para a confirmação.
export default function RevisaoPublicar({
  rascunhos,
  fonte,
  onMudar,
  onDescartar,
  onAdicionarFotos,
  onRemoverFoto,
  otimizando = '',
  erro,
  onVoltar,
  onContinuar,
}) {
  const resumo = resumoDaRevisao(rascunhos)
  const pronto = rascunhosProntos(rascunhos)
  const grupos = contarGrupos(rascunhos)

  return (
    <section className="publicar__bloco">
      <PassosPublicar atual="revisao" titulo="Revisar anúncios" onVoltar={onVoltar} />

      <header className="publicar__intro">
        <h1>Confira antes de enviar</h1>
      </header>

      <FalaDaIA texto="A IA organizou a conversa. Ajuste o que ela não acertou ou descarte o que não quer enviar." />

      {fonte === 'local' ? (
        <Alerta tipo="atencao" titulo="IA indisponível, confira com atenção">
          Os anúncios foram montados pelas regras do app. Leia cada campo antes de enviar.
        </Alerta>
      ) : null}

      {resumo.total > 0 ? (
        <ul className="publicar__contagens">
          <li className="publicar__contagem publicar__contagem--total">
            {fraseDeContagem(resumo.total, 'anúncio encontrado', 'anúncios encontrados')}
          </li>
          {resumo.repetidos > 0 ? (
            <li className="publicar__contagem publicar__contagem--repetido">
              {fraseDeContagem(resumo.repetidos, 'repetido agrupado', 'repetidos agrupados')}
            </li>
          ) : null}
          {resumo.alertas > 0 ? (
            <li className="publicar__contagem publicar__contagem--alerta">
              {fraseDeContagem(resumo.alertas, 'alerta', 'alertas')}
            </li>
          ) : null}
        </ul>
      ) : null}

      {erro ? (
        <Alerta tipo="erro" titulo="Ainda não dá para continuar">
          {erro}
        </Alerta>
      ) : null}

      {rascunhos.length === 0 ? (
        <p className="publicar__vazio">Você descartou todos os anúncios. Volte e analise outro texto.</p>
      ) : (
        <div className="publicar__lista">
          {rascunhos.map((rascunho) => (
            <CardRevisao
              key={rascunho.chave}
              rascunho={rascunho}
              erros={errosDoRascunho(rascunho)}
              repetidoNaLista={Boolean(rascunho.grupo) && grupos.get(rascunho.grupo) > 1}
              onMudar={(campo, valor) => onMudar(rascunho.chave, campo, valor)}
              onDescartar={() => onDescartar(rascunho.chave)}
              onAdicionarFotos={(arquivos) => onAdicionarFotos(rascunho.chave, arquivos)}
              onRemoverFoto={(chaveDaFoto) => onRemoverFoto(rascunho.chave, chaveDaFoto)}
              otimizando={otimizando === rascunho.chave}
            />
          ))}
        </div>
      )}

      <p className="publicar__nota">
        Nada vai para a vitrine agora. O que você confirmar entra como pendente e a equipe do ISAC confere.
      </p>

      <div className="publicar__acao">
        {!pronto && resumo.total > 0 ? (
          <p className="publicar__nota">Complete os cards em aberto para continuar. O botão libera quando título, categoria, WhatsApp e bairro estiverem certos.</p>
        ) : null}
        <Botao tipo="primario" icone className="botao--largo" desabilitado={!pronto} onClick={onContinuar}>
          {textoDoContinuar(resumo.total)}
        </Botao>
        <Botao tipo="secundario" className="botao--largo" onClick={onVoltar}>
          Voltar
        </Botao>
      </div>
    </section>
  )
}
