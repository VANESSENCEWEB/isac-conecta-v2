import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeAviso, IconeVoltar } from '../../components/Icones.jsx'
import { idsDasCategorias, importarConvites } from '../../services/convites.js'
import { classificarConvites } from '../../services/ia.js'
import { dividirConversa, juntarItens, linhaDoConvite } from '../../utils/convites.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { CATEGORIAS_DO_ANUNCIO, mascararWhatsapp } from '../../utils/rascunhoAnuncio.js'
import './Equipe.css'

const TAMANHO_MAXIMO_DO_ARQUIVO = 2 * 1024 * 1024 // 2 MB: uma conversa de texto bem grande

// Um anúncio achado na conversa: quem postou, o rascunho e a escolha de importar.
// Recebe o item, se está marcado e as funções de marcar e de trocar a categoria.
// Devolve o item da lista.
function ItemAchado({ item, marcado, onMarcar, onCategoria }) {
  const preco = formatarPreco({ preco: item.preco, tipoPreco: item.tipo_preco })

  return (
    <li className={marcado ? 'achado achado--marcado' : 'achado'}>
      <label className="achado__marcar">
        <input type="checkbox" checked={marcado} onChange={(evento) => onMarcar(evento.target.checked)} />
        <span>Convidar</span>
      </label>
      <div className="achado__corpo">
        <p className="achado__quem">
          {item.nome_no_grupo || 'Sem nome'} · {item.telefone ? mascararWhatsapp(item.telefone) : 'sem telefone (convite pelo grupo)'}
        </p>
        <h3>{item.titulo}</h3>
        <p className="fila__linha">
          {preco.principal}
          {preco.sufixo}
          {item.bairro ? ` · ${item.bairro}` : ''}
        </p>
        <label className="achado__categoria">
          <span>Categoria</span>
          <select value={item.categoria || ''} onChange={(evento) => onCategoria(evento.target.value)}>
            <option value="">Escolha</option>
            {CATEGORIAS_DO_ANUNCIO.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>{categoria.nome}</option>
            ))}
          </select>
        </label>
        {item.alerta ? (
          <p className="fila__aviso fila__aviso--golpe">
            <IconeAviso />
            <span>{item.alerta}</span>
          </p>
        ) : null}
      </div>
    </li>
  )
}

// Tela "Importar o grupo" (D15): a equipe cola ou escolhe o .txt da conversa, a IA acha
// os anúncios e cada um vira um convite (fora da vitrine, esperando o dono confirmar).
// A conversa fica só na memória deste aparelho; os nomes nunca vão para a IA.
// Não recebe propriedades.
// Devolve a página.
export default function ImportarConvites() {
  const navigate = useNavigate()
  const [grupo, setGrupo] = useState('')
  const [texto, setTexto] = useState('')
  const [lendo, setLendo] = useState('') // "Lendo parte 2 de 4…"
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [itens, setItens] = useState(null)
  const [marcados, setMarcados] = useState({})
  const [salvando, setSalvando] = useState(false)

  // Lê o .txt exportado do WhatsApp (sem mandar para lugar nenhum).
  // Recebe o evento do campo de arquivo.
  // Não devolve valor.
  async function aoEscolherArquivo(evento) {
    const arquivo = evento.target.files?.[0]
    evento.target.value = ''

    if (!arquivo) {
      return
    }

    if (arquivo.size > TAMANHO_MAXIMO_DO_ARQUIVO) {
      setErro('O arquivo é grande demais (máximo 2 MB). Exporte um período menor do grupo.')
      return
    }

    setTexto(await arquivo.text())
    setErro('')
  }

  // Manda a conversa para a IA, uma parte de cada vez, e junta os anúncios achados.
  // Não recebe argumentos.
  // Não devolve valor.
  async function lerConversa() {
    const { partes, cortado } = dividirConversa(texto)

    if (!partes.length) {
      setErro('Cole a conversa do grupo ou escolha o arquivo .txt.')
      return
    }

    setErro('')
    setAviso(cortado ? 'A conversa é muito longa: lemos só o começo (até 80 mil letras). Importe o resto depois.' : '')
    const respostas = []

    for (let posicao = 0; posicao < partes.length; posicao += 1) {
      setLendo(`Lendo parte ${posicao + 1} de ${partes.length}…`)
      const { resultado, erro: erroDaIa } = await classificarConvites(partes[posicao])

      if (erroDaIa) {
        setLendo('')
        setErro(erroDaIa)
        return
      }

      respostas.push(resultado)
    }

    const achados = juntarItens(respostas)
    setLendo('')
    setItens(achados)
    // Começa com tudo marcado, menos o que tem alerta de golpe (a equipe decide).
    setMarcados(Object.fromEntries(achados.map((item) => [item.chave, !item.alerta])))
  }

  // Troca a categoria de um item (quando a IA não achou ou errou).
  // Recebe a chave do item e o slug.
  // Não devolve valor.
  function mudarCategoria(chave, categoria) {
    setItens((atuais) => atuais.map((item) => (item.chave === chave ? { ...item, categoria } : item)))
  }

  // Grava os convites marcados e volta para a fila.
  // Não recebe argumentos.
  // Não devolve valor.
  async function criarConvites() {
    const escolhidos = itens.filter((item) => marcados[item.chave])

    if (escolhidos.some((item) => !item.categoria)) {
      setErro('Escolha a categoria de todos os anúncios marcados.')
      return
    }

    setSalvando(true)
    setErro('')
    const { ids, erro: erroCategorias } = await idsDasCategorias()

    if (erroCategorias) {
      setSalvando(false)
      setErro(erroCategorias)
      return
    }

    const linhas = escolhidos.map((item) => linhaDoConvite(item, grupo, ids)).filter(Boolean)

    if (linhas.length < escolhidos.length) {
      setSalvando(false)
      setErro('Algum anúncio está numa categoria desligada ou sem título. Troque a categoria ou desmarque.')
      return
    }

    const resposta = await importarConvites(linhas)
    setSalvando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    // A conversa sai da memória: só os convites ficaram guardados.
    setTexto('')
    navigate('/equipe/convites', {
      state: {
        aviso: resposta.criados === linhas.length
          ? `${resposta.criados} convite(s) na fila.`
          : `${resposta.criados} convite(s) na fila. ${linhas.length - resposta.criados} ficaram de fora porque a pessoa pediu SAIR.`,
      },
    })
  }

  const quantos = itens ? itens.filter((item) => marcados[item.chave]).length : 0

  return (
    <CascaPagina>
      <main className="equipe">
        <Link className="analise__voltar" to="/equipe/convites">
          <IconeVoltar />
          Voltar para os convites
        </Link>

        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · CONVITES</p>
          <h1>Importar o grupo</h1>
          <p>A IA acha os anúncios da conversa. Cada um vira um convite para o dono publicar, se quiser.</p>
        </header>

        <Alerta tipo="informacao" titulo="Privacidade (LGPD)">
          A conversa fica só neste aparelho e os nomes não vão para a IA. Só os anúncios marcados ficam guardados,
          e são apagados se a pessoa não responder em 7 dias.
        </Alerta>

        {itens === null ? (
          <section className="folha importar">
            <div className="campo">
              <label htmlFor="nome-do-grupo">Nome do grupo (opcional)</label>
              <input id="nome-do-grupo" className="importar__campo" value={grupo} maxLength={80} placeholder="Ex.: Grupo do bairro Gaibu" onChange={(evento) => setGrupo(evento.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor="conversa">Conversa do grupo</label>
              <textarea id="conversa" rows={8} value={texto} placeholder="Cole aqui a conversa exportada do WhatsApp" onChange={(evento) => setTexto(evento.target.value)} />
              <p className="campo__ajuda">{texto.length.toLocaleString('pt-BR')} letras · lemos até 80 mil por vez, em partes</p>
            </div>
            <label className="importar__arquivo">
              <input type="file" accept=".txt,text/plain" onChange={aoEscolherArquivo} />
              Escolher o arquivo .txt
            </label>
            {erro ? <p className="folha__erro" role="alert">{erro}</p> : null}
            {lendo ? <p role="status" aria-live="polite">{lendo}</p> : null}
            <div className="folha__acoes">
              <Botao tipo="destaque" onClick={lerConversa} desabilitado={Boolean(lendo) || texto.trim().length < 5}>
                {lendo ? 'Lendo…' : 'Ler a conversa'}
              </Botao>
            </div>
          </section>
        ) : (
          <>
            {aviso ? <Alerta tipo="atencao" titulo="Atenção">{aviso}</Alerta> : null}
            <p>
              {itens.length === 0
                ? 'A IA não achou anúncios nesta conversa.'
                : `${itens.length} anúncio(s) achado(s). Desmarque o que não quiser convidar.`}
            </p>
            <ul className="fila">
              {itens.map((item) => (
                <ItemAchado
                  key={item.chave}
                  item={item}
                  marcado={Boolean(marcados[item.chave])}
                  onMarcar={(valor) => setMarcados((atuais) => ({ ...atuais, [item.chave]: valor }))}
                  onCategoria={(categoria) => mudarCategoria(item.chave, categoria)}
                />
              ))}
            </ul>
            {erro ? <p className="folha__erro" role="alert">{erro}</p> : null}
            <div className="folha__acoes">
              <Botao tipo="cancelar" onClick={() => setItens(null)} desabilitado={salvando}>Voltar à conversa</Botao>
              <Botao tipo="destaque" onClick={criarConvites} desabilitado={salvando || quantos === 0}>
                {salvando ? 'Salvando…' : `Criar ${quantos} convite(s)`}
              </Botao>
            </div>
          </>
        )}
      </main>
    </CascaPagina>
  )
}
