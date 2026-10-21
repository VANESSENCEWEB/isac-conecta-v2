import { useEffect, useMemo, useReducer, useRef } from 'react'
import Botao from '../Botao.jsx'
import BolhaMensagem from './BolhaMensagem.jsx'
import CardMontado from './CardMontado.jsx'
import ContadorAnimado from './ContadorAnimado.jsx'
import EtapasIA from './EtapasIA.jsx'
import RoboIA from './RoboIA.jsx'
import usePrefereMenosMovimento from './usePrefereMenosMovimento.js'
import {
  DURACOES, FRASES_DA_ESPERA, contadoresFinais, contadoresParciais, escolherAnimados,
  mascararTelefone, proximoQuadro, tituloDaFase,
} from './roteiro.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { categorias } from '../../dados/categorias.js'
import './ProcessandoIA.css'

// =============================================================================
// TELA "PROCESSANDO" DA IA (Publicar anúncio · passo 2 de 3)
//
// Como usar (na página de Publicar):
//   <ProcessandoIA
//     resultado={resposta}        // null enquanto a função classificar-anuncio trabalha
//     erro={mensagemDeErro}       // texto, ou null
//     onRevisar={(r) => ...}      // vai para a Revisão com o resultado
//     onCancelar={() => ...}
//     onTentarDeNovo={() => ...}
//   />
//
// Fases: esperando → (chegou a resposta) → reproduzindo → checando → pronto
//        e "erro" a qualquer momento.
// =============================================================================

const FRASE_DO_SUBPASSO = {
  entra: 'Lendo uma mensagem do grupo…',
  le: 'Isso é um anúncio ou só conversa?',
  extrai: 'Achando preço, categoria e contato…',
  card: 'Montando o card do anúncio…',
}

const MAXIMO_NA_LISTA_FINAL = 6

// -----------------------------------------------------------------------------
// ESTADO DA TELA (reducer)
// Um reducer recebe o estado atual e uma "ação" e devolve o estado novo.
// Assim todas as mudanças de fase ficam num lugar só, fáceis de seguir.
// -----------------------------------------------------------------------------
const ESTADO_INICIAL = { fase: 'esperando', quadro: null, frase: 0, pulos: 0 }

function reducer(estado, acao) {
  switch (acao.tipo) {
    case 'reiniciar':
      return ESTADO_INICIAL
    case 'trocar-frase':
      return { ...estado, frase: (estado.frase + 1) % FRASES_DA_ESPERA.length }
    case 'chegou':
      // Sem itens para animar (ou com "reduzir movimento"): vai direto para o fim
      if (acao.direto) return { ...estado, fase: 'pronto', quadro: null }
      return { ...estado, fase: 'reproduzindo', quadro: { indice: 0, subpasso: 'entra' } }
    case 'avancar': {
      const proximo = proximoQuadro(estado.quadro, acao.total)
      if (!proximo) return { ...estado, fase: 'checando', quadro: estado.quadro }
      // Cada card que nasce faz o robô dar um pulinho
      const pulos = proximo.subpasso === 'card' ? estado.pulos + 1 : estado.pulos
      return { ...estado, quadro: proximo, pulos }
    }
    case 'concluir':
      return { ...estado, fase: 'pronto' }
    case 'erro':
      return { ...estado, fase: 'erro', quadro: null }
    default:
      return estado
  }
}

// -----------------------------------------------------------------------------
// AJUDANTES
// -----------------------------------------------------------------------------

// Monta os chips "A IA achou:" de um item (categoria, preço, contato).
// Recebe o item da resposta.
// Devolve a lista de { rotulo, tipo }. O telefone vai mascarado.
function chipsDoItem(item) {
  const chips = []
  const categoria = categorias.find((c) => c.id === item.categoria)
  if (categoria) chips.push({ rotulo: categoria.nome, tipo: 'categoria' })

  const { principal, sufixo } = formatarPreco({ preco: item.preco, tipoPreco: item.tipo_preco })
  chips.push({ rotulo: `${principal}${sufixo}`, tipo: 'preco' })

  const contato = mascararTelefone(item.whatsapp)
  if (contato) chips.push({ rotulo: contato, tipo: 'contato' })

  return chips
}

// Decide o estado de cada bolha durante a reprodução.
// Recebe a posição da bolha, o quadro atual da animação.
// Devolve 'lida', 'entrando' ou 'lendo'.
function estadoDaBolha(indice, quadro) {
  if (indice < quadro.indice) return 'lida'
  return quadro.subpasso === 'entra' ? 'entrando' : 'lendo'
}

// Frase do "log ao vivo" para cada fase.
// Recebe a fase, o estado (frase de espera e quadro), o resultado e o erro.
// Devolve o texto.
function fraseDoLog(fase, estado, resultado, erro) {
  if (fase === 'erro') return erro
  if (fase === 'esperando') return FRASES_DA_ESPERA[estado.frase]
  if (fase === 'reproduzindo') return FRASE_DO_SUBPASSO[estado.quadro.subpasso]
  if (fase === 'checando') return 'Conferindo repetidos e possíveis golpes…'

  const lidas = (resultado?.resumo?.mensagens_lidas ?? 0).toLocaleString('pt-BR')
  return `${lidas} ${lidas === '1' ? 'mensagem lida' : 'mensagens lidas'}. Tudo pronto para você revisar.`
}

// -----------------------------------------------------------------------------
// COMPONENTE
// -----------------------------------------------------------------------------
export default function ProcessandoIA({
  resultado = null,
  erro = null,
  onRevisar,
  onCancelar,
  onTentarDeNovo,
  maxAnimados = 4,   // quantos itens reais aparecem um por um
  ritmo = 1,         // multiplica os tempos (0.5 = duas vezes mais rápido)
}) {
  const parado = usePrefereMenosMovimento()
  const [estado, despachar] = useReducer(reducer, ESTADO_INICIAL)
  const refAcoes = useRef(null)
  const { fase, quadro } = estado

  const animados = useMemo(() => escolherAnimados(resultado?.itens, maxAnimados), [resultado, maxAnimados])
  const resumo = resultado?.resumo

  // 1. A resposta chegou, deu erro ou recomeçou (tentar de novo)
  useEffect(() => {
    if (erro) {
      despachar({ tipo: 'erro' })
    } else if (!resultado) {
      despachar({ tipo: 'reiniciar' })
    } else {
      despachar({ tipo: 'chegou', direto: parado || animados.length === 0 })
    }
  }, [resultado, erro, parado, animados.length])

  // 2. Enquanto espera: troca a frase do log a cada 1,8 s
  useEffect(() => {
    if (fase !== 'esperando') return undefined
    const relogio = window.setInterval(() => despachar({ tipo: 'trocar-frase' }), 1800)
    return () => window.clearInterval(relogio)
  }, [fase])

  // 3. Reproduzindo: avança um quadro depois do tempo de cada parte
  useEffect(() => {
    if (fase !== 'reproduzindo' || !quadro) return undefined
    const relogio = window.setTimeout(
      () => despachar({ tipo: 'avancar', total: animados.length }),
      DURACOES[quadro.subpasso] * ritmo,
    )
    return () => window.clearTimeout(relogio)
  }, [fase, quadro, animados.length, ritmo])

  // 4. Checando: uma pausa curta antes do "Pronto"
  useEffect(() => {
    if (fase !== 'checando') return undefined
    const relogio = window.setTimeout(() => despachar({ tipo: 'concluir' }), DURACOES.checando * ritmo)
    return () => window.clearTimeout(relogio)
  }, [fase, ritmo])

  // 5. No fim, o foco do teclado vai para o botão principal (acessibilidade)
  useEffect(() => {
    if (fase === 'pronto' || fase === 'erro') {
      refAcoes.current?.querySelector('.botao--primario')?.focus()
    }
  }, [fase])

  // ----- O que mostrar em cada fase -----
  const trabalhando = fase === 'esperando' || fase === 'reproduzindo' || fase === 'checando'
  const cardsNascidos = fase === 'reproduzindo' ? quadro.indice + (quadro.subpasso === 'card' ? 1 : 0) : animados.length
  const contadores = fase === 'pronto' || fase === 'checando'
    ? contadoresFinais(resumo)
    : fase === 'reproduzindo'
      ? contadoresParciais(resumo, animados, cardsNascidos)
      : { lidas: null, anuncios: null, paraRevisar: null } // esperando ou erro: ainda não sabemos

  // Cards: o mais novo em cima durante a reprodução; no fim, todos na ordem da conversa
  const cards = fase === 'pronto' ? (resultado?.itens ?? []) : animados.slice(0, cardsNascidos).reverse()
  const cardsVisiveis = cards.slice(0, MAXIMO_NA_LISTA_FINAL)
  const cardsEscondidos = cards.length - cardsVisiveis.length

  // Bolhas: no máximo 3 na tela (a mais nova embaixo, como no WhatsApp)
  const bolhasAteAgora = fase === 'reproduzindo' ? animados.slice(0, quadro.indice + 1) : fase === 'esperando' || fase === 'erro' ? [] : animados
  const bolhas = bolhasAteAgora.slice(-3)
  const primeiraBolha = bolhasAteAgora.length - bolhas.length

  const etapas = fase === 'esperando' ? { ativa: 0, progresso: null }
    : fase === 'reproduzindo' ? { ativa: 2, progresso: cardsNascidos / Math.max(1, animados.length) }
      : fase === 'checando' ? { ativa: 3, progresso: null }
        : { ativa: 0, progresso: 0, concluida: fase === 'pronto' }

  const totalAnuncios = resumo?.anuncios ?? 0
  const repetidos = (resultado?.itens ?? []).filter((item) => item.repetido_na_conversa).length
  const mostrarPainel = fase !== 'erro' // no erro, só a mensagem e os botões (sem painel vazio)

  return (
    <section className={`processando processando--${fase}`} aria-labelledby="processando-titulo">
      {/* Anúncio para leitores de tela: só nas mudanças de fase, para não falar sem parar */}
      <p className="processando__so-leitor" aria-live="polite">
        {fase === 'esperando' ? 'Analisando a conversa.' : null}
        {fase === 'pronto' ? `${tituloDaFase('pronto', resumo)}. ${resumo?.para_revisar ?? 0} para revisar.` : null}
        {fase === 'erro' ? erro : null}
      </p>

      {/* ---------------- COLUNA DA IA ---------------- */}
      <div className="processando__ia">
        <div className="processando__robo">
          <RoboIA estado={fase === 'pronto' ? 'pronto' : 'lendo'} pulos={estado.pulos} />
        </div>

        <p className="processando__status">
          <span className="processando__ponto" aria-hidden="true" />
          {trabalhando ? 'IA trabalhando agora' : fase === 'erro' ? 'Algo deu errado' : 'Análise concluída'}
        </p>

        <h1 id="processando-titulo" className="processando__titulo">{tituloDaFase(fase, resumo)}</h1>
        <p className="processando__subtitulo">
          {fase === 'erro'
            ? 'O seu texto não se perdeu. Tente de novo em instantes.'
            : fase === 'pronto' && totalAnuncios === 0
              ? 'Pode colar outras mensagens ou escrever o anúncio do seu jeito.'
              : 'Cada mensagem da conversa vira um anúncio. Você revisa tudo antes de publicar.'}
        </p>

        <p className="processando__log">
          <span className="processando__log-seta" aria-hidden="true">›</span>
          {/* key muda a cada frase: o React troca o elemento e a animação de entrada roda de novo */}
          <span key={fraseDoLog(fase, estado, resultado, erro)} className="processando__log-texto">
            {fraseDoLog(fase, estado, resultado, erro)}
          </span>
        </p>

        {mostrarPainel ? (
        <>
        {/* No HTML, o rótulo (dt) vem antes do número (dd); o CSS mostra o número em cima */}
        <dl className="processando__contadores">
          <div className="processando__contador">
            <dt>Mensagens lidas</dt>
            <dd><ContadorAnimado valor={contadores.lidas} /></dd>
          </div>
          <div className="processando__contador processando__contador--anuncios">
            <dt>Anúncios</dt>
            <dd><ContadorAnimado valor={contadores.anuncios} /></dd>
          </div>
          <div className="processando__contador processando__contador--revisar">
            <dt>Para revisar</dt>
            <dd><ContadorAnimado valor={contadores.paraRevisar} /></dd>
          </div>
        </dl>

        <EtapasIA {...etapas} />

        {/* A conversa do grupo, no painel verde com o fundo "aurora" */}
        <div className="conversa" aria-hidden={fase === 'esperando' ? 'true' : undefined}>
          <span className="conversa__aurora conversa__aurora--1" aria-hidden="true" />
          <span className="conversa__aurora conversa__aurora--2" aria-hidden="true" />
          <span className="conversa__aurora conversa__aurora--3" aria-hidden="true" />

          <p className="conversa__topo">
            <span>Conversa do grupo</span>
            {resumo ? <span className="conversa__arquivo">{resumo.mensagens_lidas.toLocaleString('pt-BR')} mensagens</span> : null}
          </p>

          <div className="conversa__bolhas">
            {fase === 'esperando' ? (
              <>
                <BolhaMensagem estado="esqueleto" />
                <BolhaMensagem estado="esqueleto" />
                <BolhaMensagem estado="esqueleto" />
              </>
            ) : null}

            {bolhas.map((item, posicao) => {
              const indice = primeiraBolha + posicao
              const estadoBolha = fase === 'reproduzindo' ? estadoDaBolha(indice, quadro) : 'lida'
              const atual = fase === 'reproduzindo' && indice === quadro.indice
              const mostrarChips = atual && (quadro.subpasso === 'extrai' || quadro.subpasso === 'card')
              return (
                <BolhaMensagem
                  key={`${item.indice}-${indice}`}
                  texto={item.texto_original}
                  preco={item.preco}
                  estado={estadoBolha}
                  chips={mostrarChips ? chipsDoItem(item) : []}
                />
              )
            })}

            {fase === 'pronto' && (resumo?.ignoradas ?? 0) > 0 ? (
              <p className="conversa__ignoradas">
                {resumo.ignoradas === 1 ? '1 conversa comum ignorada' : `${resumo.ignoradas.toLocaleString('pt-BR')} conversas comuns ignoradas`}
              </p>
            ) : null}
          </div>
        </div>
        </>
        ) : null}
      </div>

      {/* ---------------- COLUNA DOS CARDS ---------------- */}
      <div className="processando__cards">
        {mostrarPainel ? (
        <>
        <p className="processando__ponte" aria-hidden="true">
          <span>↓</span> {fase === 'pronto' ? 'Tudo organizado em cards' : 'Cada mensagem vira um card'}
        </p>

        <div className="processando__cards-topo">
          <h2>Anúncios montados pela IA</h2>
          <span>
            {fase !== 'pronto'
              ? `${contadores.anuncios ?? 0} até agora`
              : repetidos > 0
                ? `${totalAnuncios} + ${repetidos} ${repetidos === 1 ? 'repetido' : 'repetidos'}`
                : `${totalAnuncios} para revisar`}
          </span>
        </div>

        <div className="processando__lista">
          {trabalhando && fase !== 'checando' ? <CardMontado montando /> : null}
          {cardsVisiveis.map((item) => (
            <CardMontado key={`card-${item.indice}`} item={item} />
          ))}
          {fase === 'pronto' && cardsEscondidos > 0 ? (
            <p className="processando__mais">+ {cardsEscondidos} na tela de Revisão</p>
          ) : null}
        </div>
        </>
        ) : null}

        {fase === 'pronto' && totalAnuncios > 0 ? (
          <p className="processando__aviso">
            {resumo.para_revisar > 0
              ? `${resumo.para_revisar} ${resumo.para_revisar === 1 ? 'anúncio ficou' : 'anúncios ficaram'} para você conferir com atenção. `
              : ''}
            Nada vai para a vitrine sem a sua revisão e a da moderação.
          </p>
        ) : null}

        {fase === 'pronto' && resultado?.fonte === 'local' ? (
          <p className="processando__aviso processando__aviso--local">
            A IA estava indisponível agora: os anúncios foram montados pelas regras do app. Confira cada campo.
          </p>
        ) : null}

        {/* ---------------- AÇÕES ---------------- */}
        <div className="processando__acoes" ref={refAcoes}>
          {fase === 'pronto' && totalAnuncios > 0 ? (
            <Botao tipo="primario" icone onClick={() => onRevisar?.(resultado)}>
              {totalAnuncios === 1 ? 'Revisar 1 anúncio' : `Revisar ${totalAnuncios} anúncios`}
            </Botao>
          ) : null}

          {fase === 'erro' ? (
            <Botao tipo="primario" onClick={() => onTentarDeNovo?.()}>Tentar de novo</Botao>
          ) : null}

          {fase === 'pronto' && totalAnuncios === 0 ? (
            <Botao tipo="primario" onClick={() => onCancelar?.()}>Voltar e tentar de novo</Botao>
          ) : (
            <Botao tipo="secundario" onClick={() => onCancelar?.()}>Cancelar</Botao>
          )}

          {fase === 'reproduzindo' || fase === 'checando' ? (
            <button type="button" className="processando__pular" onClick={() => despachar({ tipo: 'concluir' })}>
              Ver resultado agora
            </button>
          ) : null}
        </div>
      </div>
    </section>
  )
}
