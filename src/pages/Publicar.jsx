import { useEffect, useRef, useState } from 'react'
import CascaPagina from '../components/CascaPagina.jsx'
import ProcessandoIA from '../components/motion/ProcessandoIA.jsx'
import { useSessao } from '../hooks/useSessao.js'
import { criarAnuncios } from '../services/anuncios.js'
import { classificarTexto, LIMITE_DE_CARACTERES } from '../services/ia.js'
import { cortarTexto } from '../utils/cortarTexto.js'
import {
  atualizarRascunho,
  descartarRascunho,
  montarRascunhos,
  rascunhosProntos,
} from '../utils/rascunhoAnuncio.js'
import ConfirmacaoPublicar from './publicar/ConfirmacaoPublicar.jsx'
import EntradaPublicar from './publicar/EntradaPublicar.jsx'
import EnviadoModeracao from './publicar/EnviadoModeracao.jsx'
import PassosPublicar from './publicar/PassosPublicar.jsx'
import RevisaoPublicar from './publicar/RevisaoPublicar.jsx'
import './Publicar.css'

// Frase de quando o arquivo ou o texto passa de 8.000 caracteres.
// Recebe o resultado de cortarTexto.
// Devolve a frase, ou vazio se não cortou.
function avisoDoCorte(resultado) {
  if (!resultado.cortou) {
    return ''
  }

  const total = resultado.total.toLocaleString('pt-BR')
  return `O texto tinha ${total} caracteres. Usamos só os primeiros 8.000. O resto foi cortado.`
}

// Diz se o arquivo escolhido é um .txt.
// Recebe o arquivo do input.
// Devolve true quando o nome termina em .txt.
function arquivoTxt(arquivo) {
  return String(arquivo?.name || '').toLowerCase().endsWith('.txt')
}

// Página /publicar: Entrada, Processando, Revisão e Confirmação.
// Não recebe propriedades. O bairro da conta completa o card quando a IA não acha.
// Devolve o passo atual, dentro da casca com cabeçalho e barra.
export default function Publicar() {
  const { bairro } = useSessao()
  const exemploAplicado = useRef(false)
  const [passo, setPasso] = useState('entrada')
  const [texto, setTexto] = useState('')
  const [origem, setOrigem] = useState('colado')
  const [nomeArquivo, setNomeArquivo] = useState('')
  const [avisoCorte, setAvisoCorte] = useState('')
  const [erroEntrada, setErroEntrada] = useState('')
  const [resultado, setResultado] = useState(null)
  const [erroIa, setErroIa] = useState(null)
  const [rascunhos, setRascunhos] = useState([])
  const [fonte, setFonte] = useState('')
  const [erroRevisao, setErroRevisao] = useState('')
  const [aceitou, setAceitou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const [enviados, setEnviados] = useState([])

  // Sobe a página a cada passo, para o título não ficar escondido atrás do cabeçalho.
  // A dependência é o passo.
  // Não devolve valor.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [passo])

  // No npm run dev, /publicar?exemplo=1 abre a revisão com a resposta de demonstração.
  // Não chama a IA. Some no build de produção.
  useEffect(() => {
    if (!import.meta.env.DEV || exemploAplicado.current) {
      return undefined
    }

    if (new URLSearchParams(window.location.search).get('exemplo') !== '1') {
      return undefined
    }

    // O modo estrito do React liga e desliga o efeito uma vez.
    // A marca só fica verdadeira depois que a resposta chega, senão a revisão não abre.
    let viva = true

    import('../components/motion/demo/respostaDeExemplo.js').then((modulo) => {
      if (!viva) {
        return
      }

      exemploAplicado.current = true
      setRascunhos(montarRascunhos(modulo.RESPOSTA_DE_EXEMPLO.itens, bairro))
      setFonte(modulo.RESPOSTA_DE_EXEMPLO.fonte || 'ia')
      setPasso('revisao')
    })

    return () => {
      viva = false
    }
  }, [bairro])

  // Guarda o texto digitado. Se não veio de arquivo, a origem é "colado".
  // Recebe o texto novo.
  // Não devolve valor.
  function aoDigitar(valor) {
    const cortado = cortarTexto(valor, LIMITE_DE_CARACTERES)
    setTexto(cortado.texto)
    setAvisoCorte(avisoDoCorte(cortado))
    setErroEntrada('')

    if (!nomeArquivo) {
      setOrigem('colado')
    }
  }

  // Lê o .txt com file.text(), corta em 8.000 e avisa se cortar.
  // Recebe o arquivo escolhido.
  // Não devolve valor.
  async function aoImportar(arquivo) {
    if (!arquivoTxt(arquivo)) {
      setErroEntrada('Escolha um arquivo .txt exportado do WhatsApp.')
      return
    }

    let lido = ''

    try {
      lido = await arquivo.text()
    } catch {
      setErroEntrada('Não conseguimos ler esse arquivo. Exporte de novo, sem mídia.')
      return
    }

    const cortado = cortarTexto(lido, LIMITE_DE_CARACTERES)

    if (!cortado.texto.trim()) {
      setErroEntrada('Esse arquivo está vazio.')
      return
    }

    setTexto(cortado.texto)
    setAvisoCorte(avisoDoCorte(cortado))
    setNomeArquivo(arquivo.name)
    setOrigem('importado')
    setErroEntrada('')
  }

  // Esquece o arquivo importado e o texto que ele trouxe.
  // Não recebe argumentos.
  // Não devolve valor.
  function tirarArquivo() {
    setNomeArquivo('')
    setTexto('')
    setOrigem('colado')
    setAvisoCorte('')
  }

  // Manda o texto para a IA e mostra a tela Processando enquanto espera.
  // Não recebe argumentos.
  // Não devolve valor. O resultado chega no estado.
  async function analisar() {
    const cortado = cortarTexto(texto, LIMITE_DE_CARACTERES)

    if (cortado.cortou) {
      setTexto(cortado.texto)
      setAvisoCorte(avisoDoCorte(cortado))
      setPasso('entrada')
      return
    }

    if (cortado.texto.trim().length < 5) {
      setErroEntrada('Cole pelo menos uma mensagem.')
      setPasso('entrada')
      return
    }

    setPasso('processando')
    setResultado(null)
    setErroIa(null)
    const resposta = await classificarTexto(cortado.texto)
    setResultado(resposta.resultado)
    setErroIa(resposta.erro || null)
  }

  // Abre a revisão com os cards, já incluindo o que a pessoa marcou como anúncio.
  // Recebe a resposta que a tela Processando entrega no onRevisar.
  // Não devolve valor.
  function abrirRevisao(resposta) {
    setRascunhos(montarRascunhos(resposta?.itens, bairro))
    setFonte(resposta?.fonte || '')
    setErroRevisao('')
    setPasso('revisao')
  }

  // Volta para a entrada sem apagar o texto.
  // Não recebe argumentos.
  // Não devolve valor.
  function voltarEntrada() {
    setResultado(null)
    setErroIa(null)
    setPasso('entrada')
  }

  // Atualiza um campo de um card.
  // Recebe a chave, o campo e o valor.
  // Não devolve valor.
  function mudarRascunho(chave, campo, valor) {
    setRascunhos((atual) => atualizarRascunho(atual, chave, campo, valor))
    setErroRevisao('')
  }

  // Tira um card da lista que vai para a moderação.
  // Recebe a chave do card.
  // Não devolve valor.
  function descartar(chave) {
    setRascunhos((atual) => descartarRascunho(atual, chave))
    setErroRevisao('')
  }

  // Segue para a confirmação só quando todos os cards estão preenchidos.
  // Não recebe argumentos.
  // Não devolve valor.
  function irParaConfirmacao() {
    if (!rascunhosProntos(rascunhos)) {
      setErroRevisao('Corrija os cards com aviso, ou descarte os que não quer enviar.')
      return
    }

    setErroEnvio('')
    setPasso('confirmacao')
  }

  // Grava os anúncios como pendentes, depois que a caixa de responsabilidade foi marcada.
  // Não recebe argumentos.
  // Não devolve valor. Se der certo, mostra "Enviado para a moderação".
  async function confirmar() {
    if (!aceitou) {
      setErroEnvio('Marque que o anúncio é de sua responsabilidade.')
      return
    }

    if (!rascunhosProntos(rascunhos)) {
      setErroRevisao('Corrija os cards com aviso, ou descarte os que não quer enviar.')
      setPasso('revisao')
      return
    }

    setEnviando(true)
    setErroEnvio('')
    const gravacao = await criarAnuncios(rascunhos, { origem, textoColado: texto })
    setEnviando(false)

    if (gravacao.erro) {
      setEnviados(gravacao.anuncios || [])
      setErroEnvio(gravacao.erro)
      return
    }

    setEnviados(gravacao.anuncios)
    setPasso('enviado')
  }

  // Limpa a página para publicar outra conversa.
  // Não recebe argumentos.
  // Não devolve valor.
  function publicarOutro() {
    setPasso('entrada')
    setTexto('')
    setOrigem('colado')
    setNomeArquivo('')
    setAvisoCorte('')
    setErroEntrada('')
    setResultado(null)
    setErroIa(null)
    setRascunhos([])
    setFonte('')
    setErroRevisao('')
    setAceitou(false)
    setErroEnvio('')
    setEnviados([])
  }

  return (
    <CascaPagina>
      <main className={`publicar publicar--${passo}`}>
        {passo === 'entrada' ? (
          <EntradaPublicar
            texto={texto}
            onTexto={aoDigitar}
            avisoCorte={avisoCorte}
            nomeArquivo={nomeArquivo}
            onArquivo={aoImportar}
            onTirarArquivo={tirarArquivo}
            erro={erroEntrada}
            onAnalisar={analisar}
          />
        ) : null}

        {passo === 'processando' ? (
          <section className="publicar__bloco">
            <PassosPublicar atual="processando" titulo="Organizando com a IA" />
            <ProcessandoIA
              resultado={resultado}
              erro={erroIa}
              onRevisar={abrirRevisao}
              onCancelar={voltarEntrada}
              onTentarDeNovo={analisar}
            />
          </section>
        ) : null}

        {passo === 'revisao' ? (
          <RevisaoPublicar
            rascunhos={rascunhos}
            fonte={fonte}
            onMudar={mudarRascunho}
            onDescartar={descartar}
            erro={erroRevisao}
            onVoltar={voltarEntrada}
            onContinuar={irParaConfirmacao}
          />
        ) : null}

        {passo === 'confirmacao' ? (
          <ConfirmacaoPublicar
            rascunhos={rascunhos}
            aceitou={aceitou}
            onAceitar={setAceitou}
            enviando={enviando}
            erro={erroEnvio}
            onVoltar={() => setPasso('revisao')}
            onConfirmar={confirmar}
          />
        ) : null}

        {passo === 'enviado' ? (
          <EnviadoModeracao anuncios={enviados} onOutro={publicarOutro} />
        ) : null}
      </main>
    </CascaPagina>
  )
}
