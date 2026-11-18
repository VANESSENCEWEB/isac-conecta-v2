import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import GaleriaFotos from '../../components/GaleriaFotos.jsx'
import { IconeAviso, IconeCamadas, IconeVoltar } from '../../components/Icones.jsx'
import SeloStatus from '../../components/SeloStatus.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { buscarParaAnalise, listarFila, moderarAnuncio } from '../../services/moderacao.js'
import { TEXTOS_DA_ACAO, tempoNaFila } from '../../utils/decisaoModeracao.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { mascararWhatsapp } from '../../utils/rascunhoAnuncio.js'
import FolhaDecisao from './FolhaDecisao.jsx'
import './Equipe.css'

const NOMES_DAS_ACOES = { aprovar: 'Aprovado', ajuste: 'Ajuste pedido', recusar: 'Recusado', retirar: 'Retirado do ar', manter: 'Mantido no ar' }

// Escreve a data do histórico como "23/10, 14:05".
// Recebe a data em texto (ISO).
// Devolve o texto.
function dataCurta(dataIso) {
  return new Date(dataIso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

// O card como a IA montou: é isso que vai para a vitrine se for aprovado.
// Recebe o anúncio.
// Devolve o bloco com título, preço, categoria, bairro, contato, descrição e detalhes.
function CardMontado({ anuncio }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)

  return (
    <section className="analise__bloco" aria-labelledby="titulo-card">
      <h2 id="titulo-card" className="analise__rotulo">Como vai aparecer na vitrine</h2>
      <div className="analise__card">
        {anuncio.fotos.length ? (
          <div className="analise__galeria">
            {/* Setas, contador e miniaturas: a equipe vê todas as fotos. Tocar na foto abre em tamanho grande. */}
            <GaleriaFotos
              fotos={anuncio.fotos}
              titulo={`de ${anuncio.titulo}`}
              miniaturas
              aoAbrir={(url) => window.open(url, '_blank', 'noopener,noreferrer')}
            />
          </div>
        ) : (
          <p className="analise__sem-foto">Sem foto{['produtos', 'imoveis'].includes(anuncio.categoria) ? ': produto e imóvel precisam de foto para aprovar (D19).' : '.'}</p>
        )}
        <span className={`fila__selo fila__selo--${categoria.circulo}`}>{categoria.selo}</span>
        <h3>{anuncio.titulo}</h3>
        <p className="analise__preco">
          {preco.principal}
          {preco.sufixo}
        </p>
        <dl className="analise__dados">
          <div><dt>Bairro</dt><dd>{anuncio.bairro}</dd></div>
          <div><dt>WhatsApp</dt><dd>{mascararWhatsapp(anuncio.whatsapp) || '—'}</dd></div>
          <div>
            <dt>Quem publicou</dt>
            <dd>{anuncio.autorId ? <Link to={`/equipe/usuarios/${anuncio.autorId}`}>{anuncio.nomeAnunciante}</Link> : anuncio.nomeAnunciante}</dd>
          </div>
          <div><dt>Origem</dt><dd>{anuncio.origem === 'importado' ? 'Conversa do grupo' : 'Colado pela pessoa'}</dd></div>
          {anuncio.detalhes.map((item) => (
            <div key={item.rotulo}><dt>{item.rotulo}</dt><dd>{item.valor}</dd></div>
          ))}
        </dl>
        {anuncio.descricao ? <p className="analise__descricao">{anuncio.descricao}</p> : null}
      </div>
    </section>
  )
}

// Tela de Análise (RF32): texto original ao lado do card montado, avisos e as três decisões.
// Não recebe propriedades: o id vem da rota /equipe/anuncio/:id.
// Devolve a página.
export default function AnaliseAnuncio() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [carga, setCarga] = useState({ id: null, anuncio: null, historico: [], erro: '' })
  const [acao, setAcao] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erroServidor, setErroServidor] = useState('')
  const [resultado, setResultado] = useState(null)
  const [tentativa, setTentativa] = useState(0)

  // Carrega o anúncio e o histórico quando o id muda (ou depois de decidir).
  useEffect(() => {
    let viva = true

    buscarParaAnalise(id).then((resposta) => {
      if (viva) {
        setCarga({ id, ...resposta })
      }
    })

    return () => {
      viva = false
    }
  }, [id, tentativa])

  const carregando = carga.id !== id
  const anuncio = carregando ? null : carga.anuncio

  // Abre a folha de uma ação.
  // Recebe "aprovar", "ajuste" ou "recusar".
  // Não devolve valor.
  function abrirFolha(proxima) {
    setAcao(proxima)
    setErroServidor('')
  }

  // Grava a decisão no banco e mostra o resultado.
  // Recebe { acao, motivo, mensagem } da folha.
  // Não devolve valor.
  async function confirmar(decisao) {
    setEnviando(true)
    setErroServidor('')
    const resposta = await moderarAnuncio({ anuncioId: id, ...decisao })
    setEnviando(false)

    if (resposta.erro) {
      setErroServidor(resposta.erro)
      return
    }

    setResultado({ acao: decisao.acao })
    setAcao('')
    setTentativa((atual) => atual + 1)
  }

  // Abre o próximo anúncio da fila, ou volta para a fila vazia.
  // Não recebe argumentos.
  // Não devolve valor.
  async function irParaOProximo() {
    const fila = await listarFila()
    const proximo = fila.anuncios.find((item) => item.id !== id)
    setResultado(null)
    navigate(proximo ? `/equipe/anuncio/${proximo.id}` : '/equipe/fila')
  }

  return (
    <CascaPagina>
      <main className="equipe analise">
        <Link className="analise__voltar" to="/equipe/fila">
          <IconeVoltar />
          Voltar para a fila
        </Link>

        {carregando ? <p aria-busy="true">Carregando o anúncio…</p> : null}

        {!carregando && carga.erro ? (
          <Alerta tipo="erro" titulo="Não foi possível carregar">
            {carga.erro}
          </Alerta>
        ) : null}

        {!carregando && !carga.erro && !anuncio ? (
          <div className="equipe__vazio">
            <h2>Anúncio não encontrado</h2>
            <p>Ele pode ter sido apagado pelo autor.</p>
          </div>
        ) : null}

        {anuncio ? (
          <>
            <header className="equipe__cabeca">
              <p className="equipe__olho">ANÁLISE · chegou {tempoNaFila(anuncio.criadoEm)}</p>
              <h1>{anuncio.titulo}</h1>
              <SeloStatus status={anuncio.status} />
            </header>

            {resultado ? (
              <Alerta tipo="informacao" titulo="Decisão salva">
                {TEXTOS_DA_ACAO[resultado.acao].resultado}
              </Alerta>
            ) : null}

            {anuncio.alertaIa ? (
              <p className="fila__aviso fila__aviso--golpe analise__alerta">
                <IconeAviso />
                <span><strong>Alerta da IA:</strong> {anuncio.alertaIa}</span>
              </p>
            ) : null}

            {anuncio.repetidos > 0 ? (
              <p className="fila__aviso fila__aviso--repetido">
                <IconeCamadas />
                {anuncio.repetidos === 1 ? 'Já existe 1 anúncio igual (pode ser repetido).' : `Já existem ${anuncio.repetidos} anúncios iguais (podem ser repetidos).`}
              </p>
            ) : null}

            {/* Esquerda: o que a pessoa escreveu e, logo abaixo, as decisões (ficam à vista ao rolar).
                Direita: o card como vai aparecer. No celular: texto, card e decisões, nessa ordem. */}
            <div className="analise__lado-a-lado">
              <section className="analise__bloco analise__original-bloco" aria-labelledby="titulo-original">
                <h2 id="titulo-original" className="analise__rotulo">O que a pessoa escreveu</h2>
                <blockquote className="analise__original">
                  {anuncio.textoOriginal || 'O texto original não foi guardado.'}
                </blockquote>
              </section>

              <div className="analise__card-bloco">
                <CardMontado anuncio={anuncio} />
              </div>

              <div className="analise__acoes">
                {anuncio.status === 'pendente' && !acao ? (
                  <div className="analise__decisoes">
                    <Botao tipo="primario" onClick={() => abrirFolha('aprovar')}>Aprovar</Botao>
                    <Botao tipo="secundario" onClick={() => abrirFolha('ajuste')}>Pedir ajuste</Botao>
                    <Botao tipo="perigo-contorno" onClick={() => abrirFolha('recusar')}>Recusar</Botao>
                  </div>
                ) : null}

                {acao ? (
                  <FolhaDecisao
                    key={acao}
                    acao={acao}
                    enviando={enviando}
                    erroServidor={erroServidor}
                    onConfirmar={confirmar}
                    onCancelar={() => setAcao('')}
                  />
                ) : null}

                {anuncio.status !== 'pendente' ? (
                  <div className="analise__decisoes">
                    <Botao tipo="primario" icone onClick={irParaOProximo}>Próximo da fila</Botao>
                  </div>
                ) : null}
              </div>
            </div>

            {carga.historico.length > 0 ? (
              <section className="analise__bloco" aria-labelledby="titulo-historico">
                <h2 id="titulo-historico" className="analise__rotulo">Histórico</h2>
                <ul className="analise__historico">
                  {carga.historico.map((item) => (
                    <li key={item.criado_em}>
                      <strong>{NOMES_DAS_ACOES[item.acao] || item.acao}</strong> · {dataCurta(item.criado_em)}
                      {item.motivo ? <span> · {item.motivo}</span> : null}
                      {item.mensagem ? <q>{item.mensagem}</q> : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </>
        ) : null}
      </main>
    </CascaPagina>
  )
}
