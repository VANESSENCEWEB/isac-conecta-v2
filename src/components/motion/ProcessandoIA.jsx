import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import Botao from '../Botao.jsx'
import BolhaMensagem from './BolhaMensagem.jsx'
import CardMontado from './CardMontado.jsx'
import ConversasIgnoradas from './ConversasIgnoradas.jsx'
import ContadorAnimado from './ContadorAnimado.jsx'
import EtapasIA from './EtapasIA.jsx'
import RoboIA from './RoboIA.jsx'
import usePrefereMenosMovimento from './usePrefereMenosMovimento.js'
import {
  DURACOES, FRASES_DA_ESPERA, contadoresFinais, contadoresParciais, escolherAnimados,
  juntarIncluidos, mascararTelefone, proximoQuadro, textoDoMotivo, tituloDaFase,
} from './roteiro.js'
import { classificarTexto } from '../../services/ia.js'
import { precisaDeFoto } from '../../utils/rascunhoAnuncio.js'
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
//     onTentarDeNovo={() => ...}   // também é o "Analisar de novo" do final
//   />
//
// "Conferir conversas ignoradas": no final, a pessoa vê o que ficou de fora e
// pode marcar "É anúncio". A tela chama a função de novo só com aquela mensagem
// (aoConferirIgnorada) e o card entra na lista com a etiqueta "Você incluiu".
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
const BOLHAS_NA_TELA = 6
 // no celular, o CSS esconde as mais antigas e deixa 3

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
    case 'pulo':
      return { ...estado, pulos: estado.pulos + 1 }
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
  const lidasTexto = `${lidas} ${lidas === '1' ? 'mensagem lida' : 'mensagens lidas'}`

  // Sem anúncios, não faz sentido dizer que há algo para revisar
  if ((resultado?.resumo?.anuncios ?? 0) === 0) {
    return `${lidasTexto}. Nenhuma parece um anúncio.`
  }

  return `${lidasTexto}. Tudo pronto para você revisar.`
}

// Pede para a IA montar o card de uma mensagem que a pessoa marcou como anúncio.
// Recebe o texto da mensagem.
// Devolve { resultado, erro }, igual ao classificarTexto.
// Nomes dos tipos de anúncio que exigem foto, para a frase do próximo passo.
// Recebe a lista de ids ("imoveis", "produtos").
// Devolve "imóveis", "produtos" ou "imóveis e produtos".
function nomesDosTipos(ids) {
  const nomes = ids.map((id) => (id === 'imoveis' ? 'imóveis' : 'produtos'))
  return nomes.join(' e ')
}

function conferirComAIA(texto) {
  return classificarTexto(texto, { forcarAnuncio: true })
}

// Estado vazio da conferência das ignoradas (para cada resposta nova, começa assim)
const CONFERENCIA_VAZIA = { incluidos: [], incluindo: [], aberta: false, erro: '' }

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
  aoConferirIgnorada = conferirComAIA, // dá para trocar (na demonstração, uma IA de mentira)
}) {
  const parado = usePrefereMenosMovimento()
  const [estado, despachar] = useReducer(reducer, ESTADO_INICIAL)
  const refAcoes = useRef(null)
  const { fase, quadro } = estado

  const animados = useMemo(() => escolherAnimados(resultado?.itens, maxAnimados), [resultado, maxAnimados])

  // Conferência das ignoradas. Fica guardada junto com a resposta a que pertence ("de"):
  // quando chega uma resposta nova, a conferência volta a ficar vazia sozinha.
  const [guardada, setGuardada] = useState({ de: null, ...CONFERENCIA_VAZIA })
  const conferencia = guardada.de === resultado ? guardada : { de: resultado, ...CONFERENCIA_VAZIA }
  const final = useMemo(() => juntarIncluidos(resultado, conferencia.incluidos), [resultado, conferencia.incluidos])
  const resumo = final?.resumo

  // Muda a conferência sem perder o que já havia (a função recebe o estado atual e devolve o novo).
  function mudarConferencia(mudanca) {
    setGuardada((atual) => {
      const base = atual.de === resultado ? atual : { de: resultado, ...CONFERENCIA_VAZIA }
      return { ...base, ...mudanca(base) }
    })
  }

  // A pessoa tocou em "É anúncio" numa mensagem ignorada.
  // Recebe a mensagem { indice, texto }.
  // Não devolve valor: o card novo aparece na lista quando a IA responde.
  async function incluirIgnorada(mensagem) {
    mudarConferencia((c) => ({ incluindo: [...c.incluindo, mensagem.indice], erro: '' }))

    const { resultado: resposta, erro: falha } = await aoConferirIgnorada(mensagem.texto)
    const item = resposta?.itens?.[0]

    if (falha || !item) {
      mudarConferencia((c) => ({
        incluindo: c.incluindo.filter((i) => i !== mensagem.indice),
        erro: falha || 'Não deu para montar esse anúncio. Tente de novo.',
      }))
      return
    }

    // O card guarda o índice da mensagem original e a marca "Você incluiu"
    const novo = { ...item, indice: mensagem.indice, texto_original: mensagem.texto, incluido_manual: true }
    mudarConferencia((c) => ({
      incluindo: c.incluindo.filter((i) => i !== mensagem.indice),
      incluidos: [...c.incluidos, novo],
    }))
    despachar({ tipo: 'pulo' }) // o robô comemora com um pulinho
  }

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
  // A IA não foi usada porque a pessoa passou do limite do dia (D17)
  const limiteDaIA = resultado?.limite_ia?.atingido === true
  const trabalhando = fase === 'esperando' || fase === 'reproduzindo' || fase === 'checando'
  const cardsNascidos = fase === 'reproduzindo' ? quadro.indice + (quadro.subpasso === 'card' ? 1 : 0) : animados.length
  const contadores = fase === 'pronto' || fase === 'checando'
    ? contadoresFinais(resumo)
    : fase === 'reproduzindo'
      ? contadoresParciais(resumo, animados, cardsNascidos)
      : { lidas: null, anuncios: null, paraRevisar: null } // esperando ou erro: ainda não sabemos

  // Cards: o mais novo em cima durante a reprodução; no fim, os incluídos à mão
  // primeiro (para a pessoa ver que entraram) e depois os outros, na ordem da conversa
  const cards = fase === 'pronto'
    ? [...conferencia.incluidos.slice().reverse(), ...(resultado?.itens ?? [])]
    : animados.slice(0, cardsNascidos).reverse()
  const cardsVisiveis = cards.slice(0, MAXIMO_NA_LISTA_FINAL)
  const cardsEscondidos = cards.length - cardsVisiveis.length

  // Bolhas: até 8 (a mais nova embaixo, como no WhatsApp).
  // No celular o CSS mostra só as 3 últimas; no computador grande, as 8 enchem o painel.
  const bolhasAteAgora = fase === 'reproduzindo' ? animados.slice(0, quadro.indice + 1) : fase === 'esperando' || fase === 'erro' ? [] : animados
  const bolhas = bolhasAteAgora.slice(-BOLHAS_NA_TELA)
  const primeiraBolha = bolhasAteAgora.length - bolhas.length

  const etapas = fase === 'esperando' ? { ativa: 0, progresso: null }
    : fase === 'reproduzindo' ? { ativa: 2, progresso: cardsNascidos / Math.max(1, animados.length) }
      : fase === 'checando' ? { ativa: 3, progresso: null }
        : { ativa: 0, progresso: 0, concluida: fase === 'pronto' }

  const totalAnuncios = resumo?.anuncios ?? 0
  const repetidos = (resultado?.itens ?? []).filter((item) => item.repetido_na_conversa).length
  // Anúncios que só seguem com foto (imóveis e produtos), sem contar os repetidos agrupados
  const tiposComFoto = [...new Set(cards
    .filter((item) => !item.repetido_na_conversa && precisaDeFoto(item.categoria))
    .map((item) => item.categoria))]
  const totalComFoto = cards.filter((item) => !item.repetido_na_conversa && precisaDeFoto(item.categoria)).length
  // A IA leu tudo e não achou nenhum anúncio: em vez de uma lista vazia, damos dicas
  const semAnuncios = fase === 'pronto' && totalAnuncios === 0
  const mostrarPainel = fase !== 'erro' // no erro, só a mensagem e os botões (sem painel vazio)
  // Só dá para conferir se a função mandou a lista (versões antigas mandavam só o número)
  const podeConferir = fase === 'pronto' && Array.isArray(resultado?.ignoradas) && (resumo?.ignoradas ?? 0) + conferencia.incluidos.length > 0

  return (
    <section className={`processando processando--${fase}`} aria-labelledby="processando-titulo" ref={refAcoes}>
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
        </>
        ) : null}
      </div>

      {/* ---------------- CONVERSA DO GRUPO ----------------
          No celular fica embaixo da IA; no computador grande vira a coluna do meio. */}
      {mostrarPainel ? (
      <div className="processando__palco">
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
                  antiga={posicao < bolhas.length - 3}
                  texto={item.texto_original}
                  preco={item.preco}
                  estado={estadoBolha}
                  chips={mostrarChips ? chipsDoItem(item) : []}
                />
              )
            })}

            {fase === 'pronto' && !podeConferir && (resumo?.ignoradas ?? 0) > 0 ? (
              <p className="conversa__ignoradas">
                {resumo.ignoradas === 1 ? '1 conversa comum ignorada' : `${resumo.ignoradas.toLocaleString('pt-BR')} conversas comuns ignoradas`}
              </p>
            ) : null}

            {podeConferir ? (
              <button
                type="button"
                className="conversa__conferir"
                aria-expanded={conferencia.aberta}
                aria-controls="conversas-ignoradas"
                onClick={() => mudarConferencia((c) => ({ aberta: !c.aberta }))}
              >
                {resumo.ignoradas === 1 ? '1 conversa ignorada' : `${resumo.ignoradas.toLocaleString('pt-BR')} conversas ignoradas`}
                <span>{conferencia.aberta ? 'Fechar' : 'Conferir'}</span>
              </button>
            ) : null}
          </div>
        </div>

        {podeConferir && conferencia.aberta ? (
          <ConversasIgnoradas
            ignoradas={final.ignoradas ?? []}
            total={resumo.ignoradas}
            incluindo={conferencia.incluindo}
            incluidas={conferencia.incluidos}
            erro={conferencia.erro}
            onIncluir={incluirIgnorada}
          />
        ) : null}
      </div>
      ) : null}

      {/* ---------------- COLUNA DOS CARDS ---------------- */}
      <div className="processando__cards">
        {mostrarPainel && !semAnuncios ? (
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

        {/* Sem anúncios: explica como escrever para a IA entender */}
        {semAnuncios ? (
          <div className="processando__proximo">
            <h3>Como ajudar a IA a entender</h3>
            <ul>
              <li>Diga <strong>o que é</strong>: o que você vende, oferece ou procura.</li>
              <li>Coloque o <strong>preço</strong> (ou escreva "a combinar").</li>
              <li>Para <strong>imóveis</strong>: tipo, bairro e valor. A foto é obrigatória e você adiciona na revisão.</li>
              <li>Um anúncio por mensagem. Pode colar a conversa inteira do grupo.</li>
            </ul>
          </div>
        ) : null}

        {/* Próximo passo: diz o que a pessoa vai fazer na revisão, antes dos botões */}
        {fase === 'pronto' && totalAnuncios > 0 ? (
          <div className="processando__proximo">
            <h3>Próximo passo: revisar</h3>
            <ul>
              <li>Confira título, categoria, preço e descrição de cada anúncio.</li>
              {totalComFoto > 0 ? (
                <li className="processando__proximo--foto">
                  <strong>Foto obrigatória</strong> para {nomesDosTipos(tiposComFoto)}: adicione na revisão
                  {totalComFoto === 1 ? ' (1 anúncio).' : ` (${totalComFoto} anúncios).`}
                </li>
              ) : null}
              {resumo.para_revisar > 0 ? (
                <li>{resumo.para_revisar} {resumo.para_revisar === 1 ? 'anúncio pede' : 'anúncios pedem'} atenção extra.</li>
              ) : null}
              <li>Nada vai para a vitrine sem a sua revisão e a da moderação.</li>
            </ul>
          </div>
        ) : null}

        {fase === 'pronto' && resultado?.fonte === 'local' ? (
          <p className="processando__aviso processando__aviso--local">
            {limiteDaIA
              ? `Você já usou as ${resultado.limite_ia.por_dia} análises com IA de hoje. Estes anúncios foram montados pelas regras do app: confira cada campo. Amanhã a IA volta.`
              : `${textoDoMotivo(resultado.motivo_local)} Os anúncios foram montados pelas regras do app: confira cada campo.`}
          </p>
        ) : null}

        {/* ---------------- AÇÕES ----------------
            Ordem: 1º o que a pessoa mais quer (revisar), 2º voltar e editar o texto,
            3º analisar de novo (com a explicação do que isso faz). */}
        <div className="processando__acoes">

          {fase === 'pronto' && totalAnuncios > 0 ? (
            <>
              <Botao tipo="primario" icone onClick={() => onRevisar?.(final)}>
                {totalAnuncios === 1 ? 'Revisar o anúncio' : `Revisar os ${totalAnuncios} anúncios`}
              </Botao>
              <Botao tipo="secundario" onClick={() => onCancelar?.()}>Voltar e editar o texto</Botao>
              <div className="processando__refazer">
                <p>
                  {resultado?.fonte === 'local' && !limiteDaIA
                    ? 'Estes anúncios vieram das regras do app. Dá para pedir a análise com a IA de novo.'
                    : 'Algo não saiu como esperado? A IA lê o mesmo texto outra vez e monta os anúncios de novo.'}
                </p>
                <button type="button" className="processando__pular" onClick={() => onTentarDeNovo?.()}>
                  {resultado?.fonte === 'local' && !limiteDaIA ? 'Tentar de novo com a IA' : 'Analisar o mesmo texto de novo'}
                </button>
              </div>
            </>
          ) : null}

          {fase === 'erro' ? (
            <Botao tipo="primario" onClick={() => onTentarDeNovo?.()}>Tentar de novo</Botao>
          ) : null}

          {fase === 'pronto' && totalAnuncios === 0 ? (
            <Botao tipo="primario" onClick={() => onCancelar?.()}>Voltar e editar o texto</Botao>
          ) : null}

          {fase === 'erro' || fase === 'reproduzindo' || fase === 'checando' || (fase === 'esperando') ? (
            <Botao tipo="cancelar" onClick={() => onCancelar?.()}>Cancelar</Botao>
          ) : null}

          {fase === 'pronto' && totalAnuncios === 0 ? (
            <button type="button" className="processando__pular" onClick={() => onTentarDeNovo?.()}>
              Analisar de novo
            </button>
          ) : null}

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
