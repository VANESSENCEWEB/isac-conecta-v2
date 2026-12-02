import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeVoltar } from '../../components/Icones.jsx'
import SeloStatus from '../../components/SeloStatus.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { CONTATO_ISAC } from '../../dados/contatoIsac.js'
import { buscarMeuAnuncio, encerrarAnuncio, excluirAnuncio } from '../../services/meusAnuncios.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { linksDeRevisao } from '../../utils/contatoIsac.js'
import { acoesDoStatus, explicacaoDoStatus } from '../../utils/meusAnuncios.js'
import './MeusAnuncios.css'

// Textos da confirmação de cada ação perigosa.
const CONFIRMACOES = {
  encerrar: {
    titulo: 'Encerrar este anúncio?',
    texto: 'Ele sai da vitrine e não volta. Use quando já vendeu ou não oferece mais.',
    botao: 'Sim, encerrar',
  },
  excluir: {
    titulo: 'Excluir de vez?',
    texto: 'O anúncio e o histórico dele são apagados e não dá para desfazer.',
    botao: 'Sim, excluir',
  },
}

// O retorno da equipe do ISAC (RF18): motivo e mensagem.
// Recebe o anúncio.
// Devolve o quadro amarelo (ajuste) ou vermelho (recusado), ou nada.
function RetornoDaModeracao({ anuncio }) {
  if (!['ajuste', 'recusado'].includes(anuncio.status) || !anuncio.motivo) {
    return null
  }

  return (
    <section className={`meu__retorno meu__retorno--${anuncio.status}`} aria-labelledby="titulo-retorno">
      <h2 id="titulo-retorno">{anuncio.status === 'ajuste' ? 'A equipe pediu um ajuste' : 'Por que foi recusado'}</h2>
      <p><strong>Motivo:</strong> {anuncio.motivo}</p>
      {anuncio.mensagem ? <blockquote>{anuncio.mensagem}</blockquote> : null}
      <p className="meu__assinatura">Equipe ISAC</p>
      <PedirRevisao anuncio={anuncio} />
    </section>
  )
}

// "Acha que foi um engano?": a pessoa fala com a equipe do ISAC, já com o anúncio na mensagem.
// Recebe o anúncio.
// Devolve os botões de WhatsApp e e-mail, ou um aviso se o ISAC ainda não informou o contato.
function PedirRevisao({ anuncio }) {
  const links = linksDeRevisao(anuncio, CONTATO_ISAC)
  const temContato = Boolean(links.whatsapp || links.email)

  return (
    <div className="meu__revisao">
      <p><strong>Acha que foi um engano?</strong> Fale com a equipe do ISAC. A mensagem já vai com o nome e o código do anúncio.</p>
      {temContato ? (
        <div className="meu__revisao-links">
          {links.whatsapp ? (
            <a className="botao botao--secundario" href={links.whatsapp} target="_blank" rel="noopener noreferrer">
              Falar pelo WhatsApp
            </a>
          ) : null}
          {links.email ? (
            <a className="botao botao--secundario" href={links.email}>Mandar e-mail</a>
          ) : null}
        </div>
      ) : (
        <p className="meu__assinatura">O contato do ISAC ainda vai ser informado aqui.</p>
      )}
    </div>
  )
}

// Detalhe de um anúncio da pessoa: status, retorno da moderação e as ações.
// Não recebe propriedades: o id vem da rota /meus-anuncios/:id.
// Devolve a página.
export default function MeuAnuncio() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [carga, setCarga] = useState({ id: null, anuncio: null, erro: '' })
  const [confirmando, setConfirmando] = useState('')
  const [agindo, setAgindo] = useState(false)
  const [erroAcao, setErroAcao] = useState('')
  const [recarregar, setRecarregar] = useState(0)
  const confirmacaoRef = useRef(null)

  useEffect(() => {
    let viva = true

    buscarMeuAnuncio(id).then((resultado) => {
      if (viva) {
        setCarga({ id, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [id, recarregar])

  // Leva o foco para a pergunta de confirmação quando ela aparece.
  useEffect(() => {
    if (confirmando) {
      confirmacaoRef.current?.focus()
    }
  }, [confirmando])

  const carregando = carga.id !== id
  const anuncio = carregando ? null : carga.anuncio

  // Encerra ou exclui, depois da confirmação.
  // Não recebe argumentos (a ação está em "confirmando").
  // Não devolve valor.
  async function confirmar() {
    setAgindo(true)
    setErroAcao('')
    const resultado = confirmando === 'excluir' ? await excluirAnuncio(id) : await encerrarAnuncio(id)
    setAgindo(false)

    if (resultado.erro) {
      setErroAcao(resultado.erro)
      return
    }

    if (confirmando === 'excluir') {
      navigate('/meus-anuncios')
      return
    }

    setConfirmando('')
    setRecarregar((atual) => atual + 1)
  }

  return (
    <CascaPagina>
      <main className="meus meu meu--detalhe">
        <Link className="meu__voltar" to="/meus-anuncios">
          <IconeVoltar />
          Meus anúncios
        </Link>

        {carregando ? <p aria-busy="true">Carregando…</p> : null}

        {!carregando && carga.erro ? (
          <Alerta tipo="erro" titulo="Não foi possível carregar">
            {carga.erro}
          </Alerta>
        ) : null}

        {!carregando && !carga.erro && !anuncio ? (
          <div className="meus__vazio">
            <h2>Anúncio não encontrado</h2>
            <p>Ele pode ter sido excluído, ou o link não é de um anúncio seu.</p>
          </div>
        ) : null}

        {anuncio ? (
          <ConteudoMeuAnuncio
            anuncio={anuncio}
            onPedir={setConfirmando}
            confirmando={confirmando}
            confirmacao={
              confirmando ? (
                <section className={`meu__confirmacao meu__confirmacao--${confirmando}`} aria-labelledby="titulo-confirmacao">
                  <h2 id="titulo-confirmacao" tabIndex={-1} ref={confirmacaoRef}>{CONFIRMACOES[confirmando].titulo}</h2>
                  <p>{CONFIRMACOES[confirmando].texto}</p>
                  {erroAcao ? (
                    <Alerta tipo="erro" titulo="Não deu certo">
                      {erroAcao}
                    </Alerta>
                  ) : null}
                  <div className="meu__acoes">
                    <Botao tipo="cancelar" onClick={() => setConfirmando('')} desabilitado={agindo}>Cancelar</Botao>
                    {/* Encerrar é terracota; Excluir é vermelho, porque apaga de vez. */}
                    <Botao tipo={confirmando === 'excluir' ? 'perigo' : 'destaque'} onClick={confirmar} desabilitado={agindo}>
                      {agindo ? 'Aguarde…' : CONFIRMACOES[confirmando].botao}
                    </Botao>
                  </div>
                </section>
              ) : null
            }
          />
        ) : null}
      </main>
    </CascaPagina>
  )
}

// O miolo: status, explicação, retorno, resumo do anúncio e os botões.
// Recebe o anúncio, a função que pede a confirmação, qual confirmação está aberta
// e o quadro de confirmação (já montado, ou nada).
// Devolve o conteúdo. No computador vira duas colunas: à esquerda o que é do anúncio
// (status, retorno da equipe, resumo) e à direita as ações, presas na tela ao rolar.
function ConteudoMeuAnuncio({ anuncio, onPedir, confirmando, confirmacao }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const acoes = acoesDoStatus(anuncio.status)

  return (
    <div className="meu__layout">
      <div className="meu__principal">
        <header className="meu__cabeca entra">
          <SeloStatus status={anuncio.status} />
          <h1>{anuncio.titulo}</h1>
          <p>{explicacaoDoStatus(anuncio.status)}</p>
        </header>

        <RetornoDaModeracao anuncio={anuncio} />

        <section className="meu__resumo entra" style={{ '--n': 1 }} aria-label="Como está o anúncio">
          {anuncio.fotos[0] ? <img src={anuncio.fotos[0]} alt="" /> : null}
          <dl>
            <div><dt>Categoria</dt><dd>{categoria.nome}</dd></div>
            <div><dt>Preço</dt><dd>{preco.principal}{preco.sufixo}</dd></div>
            <div><dt>Bairro</dt><dd>{anuncio.bairro}</dd></div>
          </dl>
          {anuncio.descricao ? <p>{anuncio.descricao}</p> : null}
        </section>
      </div>

      <aside className="meu__lateral entra" style={{ '--n': 2 }} aria-label="O que você pode fazer">
        <p className="meu__lateral-titulo">O que fazer agora</p>
        {confirmando ? (
          confirmacao
        ) : (
          <div className="meu__acoes">
            {acoes.editar ? (
              <Link className="botao botao--primario" to={`/meus-anuncios/${anuncio.id}/editar`}>
                {anuncio.status === 'ajuste' ? 'Editar e reenviar' : 'Editar'}
              </Link>
            ) : null}
            {anuncio.status === 'ativo' ? (
              <Link className="botao botao--secundario" to={`/anuncio/${anuncio.id}`}>Ver na vitrine</Link>
            ) : null}
            {acoes.publicarDeNovo ? (
              <Link className="botao botao--primario" to="/publicar">Publicar de novo</Link>
            ) : null}
            {acoes.encerrar ? (
              <Botao tipo="perigo-contorno" onClick={() => onPedir('encerrar')}>Encerrar</Botao>
            ) : null}
            <Botao tipo="perigo-contorno" onClick={() => onPedir('excluir')}>Excluir</Botao>
          </div>
        )}
      </aside>
    </div>
  )
}
