import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import {
  decidirDestaque,
  decidirSelo,
  listarDestaquesDaEquipe,
  listarPedidosDeSelo,
} from '../../services/comercio.js'
import { dataCurta, emReais, linkDoInstagram, situacaoDoDestaque } from '../../utils/comercio.js'
import './Equipe.css'

// Folhinha do motivo (para recusar um selo, recusar ou retirar um destaque).
// Recebe o título, o texto do botão, se está salvando, o erro, a confirmação e o cancelar.
// Devolve o formulário. O foco vai para o campo quando abre.
function FolhaMotivo({ titulo, botao, enviando, erro, onConfirmar, onCancelar }) {
  const [motivo, setMotivo] = useState('')
  const campoRef = useRef(null)

  useEffect(() => {
    campoRef.current?.focus()
  }, [])

  // Confere e manda o motivo.
  // Recebe o envio do formulário.
  // Não devolve valor.
  function aoEnviar(evento) {
    evento.preventDefault()
    onConfirmar(motivo.trim())
  }

  return (
    <form className="folha folha--recusar" onSubmit={aoEnviar} noValidate>
      <div className="campo">
        <label htmlFor="motivo-decisao">{titulo}</label>
        <textarea
          id="motivo-decisao"
          ref={campoRef}
          rows={3}
          maxLength={300}
          value={motivo}
          placeholder="A pessoa vai ler este motivo no app."
          onChange={(evento) => setMotivo(evento.target.value)}
        />
        <p className="campo__ajuda">{motivo.length} / 300</p>
      </div>
      {erro ? <p className="folha__erro" role="alert">{erro}</p> : null}
      <div className="folha__acoes">
        <Botao tipo="cancelar" onClick={onCancelar} desabilitado={enviando}>Cancelar</Botao>
        <Botao tipo="perigo" type="submit" desabilitado={enviando || motivo.trim().length < 3}>{enviando ? 'Salvando…' : botao}</Botao>
      </div>
    </form>
  )
}

// Um pedido de selo: dados enviados e as decisões (RF35).
// Recebe o pedido, a posição na lista (animação em sequência), a folha aberta, se está salvando,
// o erro e as ações.
// Devolve o item da lista.
function PedidoDeSelo({ pedido, posicao, folhaAberta, enviando, erro, onAprovar, onAbrirRecusa, onRecusar, onCancelar }) {
  const instagram = linkDoInstagram(pedido.instagram)

  return (
    <li className="cartao-conta entra" style={{ '--n': Math.min(posicao, 8) }}>
      <div className="fila__topo">
        <span className="cartao-conta__papel">Pedido de selo</span>
        <span className="fila__tempo">{dataCurta(pedido.criado_em)}</span>
      </div>
      <h3 className="fila__titulo">{pedido.nome_comercio}</h3>
      <dl className="analise__dados">
        <div><dt>Endereço</dt><dd>{pedido.endereco || '—'}</dd></div>
        <div>
          <dt>Instagram</dt>
          <dd>{instagram ? <a href={instagram} target="_blank" rel="noopener noreferrer">@{String(pedido.instagram).replace(/^@+/, '')}</a> : '—'}</dd>
        </div>
        <div><dt>Conta</dt><dd>{pedido.perfis?.nome || '—'}{pedido.perfis?.bairro ? ` · ${pedido.perfis.bairro}` : ''}</dd></div>
      </dl>
      {folhaAberta ? (
        <FolhaMotivo titulo="Motivo da recusa" botao="Recusar selo" enviando={enviando} erro={erro} onConfirmar={onRecusar} onCancelar={onCancelar} />
      ) : (
        <div className="analise__decisoes">
          <Botao tipo="destaque" onClick={onAprovar} desabilitado={enviando}>{enviando ? 'Salvando…' : 'Aprovar selo'}</Botao>
          <Botao tipo="perigo-contorno" onClick={onAbrirRecusa} desabilitado={enviando}>Recusar</Botao>
        </div>
      )}
      {!folhaAberta && erro ? <Alerta tipo="erro" titulo="Não deu certo">{erro}</Alerta> : null}
    </li>
  )
}

// Um destaque: anúncio, comércio, plano e as decisões (RN06).
// Recebe o destaque, a posição na lista (animação em sequência), a folha aberta, se está salvando,
// o erro e as ações.
// Devolve o item da lista.
function DestaqueDaEquipe({ destaque, posicao, folhaAberta, enviando, erro, onAprovar, onAbrirMotivo, onConfirmarMotivo, onCancelar }) {
  const situacao = situacaoDoDestaque(destaque)
  const emAnalise = destaque.status === 'em_analise'

  return (
    <li className={emAnalise ? 'cartao-conta cartao-conta--analise entra' : 'cartao-conta entra'} style={{ '--n': Math.min(posicao, 8) }}>
      <div className="fila__topo">
        <span className={`convite__selo convite__selo--${situacao.classe === 'recusado' ? 'encerrado' : situacao.classe}`}>{situacao.texto}</span>
        <span className="fila__tempo">{destaque.plano} · {emReais(destaque.valor)}</span>
      </div>
      <h3 className="fila__titulo">
        <Link to={`/equipe/anuncio/${destaque.anuncio_id}`}>{destaque.anuncios?.titulo || 'Anúncio'}</Link>
      </h3>
      <p className="fila__linha">
        por {destaque.perfis?.nome || '—'} · contratado em {dataCurta(destaque.criado_em)}
        {destaque.anuncios?.status && destaque.anuncios.status !== 'ativo' ? ' · o anúncio saiu do ar' : ''}
      </p>
      {folhaAberta ? (
        <FolhaMotivo
          titulo={emAnalise ? 'Motivo da recusa' : 'Motivo da retirada'}
          botao={emAnalise ? 'Recusar destaque' : 'Retirar do destaque'}
          enviando={enviando}
          erro={erro}
          onConfirmar={onConfirmarMotivo}
          onCancelar={onCancelar}
        />
      ) : (
        <div className="analise__decisoes">
          {emAnalise ? (
            <Botao tipo="destaque" onClick={onAprovar} desabilitado={enviando}>{enviando ? 'Salvando…' : 'Aprovar destaque'}</Botao>
          ) : null}
          <Botao tipo="perigo-contorno" onClick={onAbrirMotivo} desabilitado={enviando}>{emAnalise ? 'Recusar' : 'Retirar na hora'}</Botao>
        </div>
      )}
      {!folhaAberta && erro ? <Alerta tipo="erro" titulo="Não deu certo">{erro}</Alerta> : null}
    </li>
  )
}

// Um quadro do painel: título, quantidade e o conteúdo (lista ou aviso de vazio).
// Recebe o id do título, o título, a quantidade (ou null enquanto carrega) e o conteúdo (children).
// Devolve a seção.
function QuadroDoPainel({ id, titulo, quantidade, children }) {
  return (
    <section className="painel-bloco" aria-labelledby={id}>
      <div className="painel-bloco__topo">
        <h2 id={id} className="analise__rotulo">{titulo}</h2>
        {quantidade === null ? null : <span className="painel-bloco__contagem">{quantidade}</span>}
      </div>
      {children}
    </section>
  )
}

// Aviso de "nada por aqui" dentro de um quadro.
// Recebe o texto (children).
// Devolve o aviso com borda tracejada.
function QuadroVazio({ children }) {
  return <p className="painel-bloco__vazio">{children}</p>
}

// Tela "Selos e destaques" da equipe (/equipe/selos): pedidos de selo (RF35) e os
// destaques para aprovar, recusar ou retirar na hora (RN06).
// Não recebe propriedades.
// Devolve a página.
export default function SelosEDestaques() {
  const [carga, setCarga] = useState({ pronta: false, pedidos: [], destaques: [], erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [folha, setFolha] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [erro, setErro] = useState({ id: '', texto: '' })
  const [aviso, setAviso] = useState('')

  // Busca os pedidos e os destaques ao abrir e depois de cada decisão.
  useEffect(() => {
    let viva = true

    Promise.all([listarPedidosDeSelo(), listarDestaquesDaEquipe()]).then(([selos, destaques]) => {
      if (viva) {
        setCarga({ pronta: true, pedidos: selos.pedidos, destaques: destaques.destaques, erro: selos.erro || destaques.erro })
      }
    })

    return () => {
      viva = false
    }
  }, [tentativa])

  // Roda uma decisão e recarrega a lista.
  // Recebe o id do item, a função que devolve { erro } e o texto de sucesso.
  // Não devolve valor.
  async function decidir(id, acao, sucesso) {
    setOcupado(id)
    setErro({ id: '', texto: '' })
    const resposta = await acao()
    setOcupado('')

    if (resposta.erro) {
      setErro({ id, texto: resposta.erro })
      return
    }

    setFolha('')
    setAviso(sucesso)
    setTentativa((atual) => atual + 1)
  }

  // Abre a folha do motivo de um item.
  // Recebe o id.
  // Não devolve valor.
  function abrirFolha(id) {
    setFolha(id)
    setErro({ id: '', texto: '' })
    setAviso('')
  }

  const emAnalise = carga.destaques.filter((destaque) => destaque.status === 'em_analise')
  const ativos = carga.destaques.filter((destaque) => destaque.status === 'ativo')

  // Desenha um destaque com as ações certas.
  // Recebe o destaque e a posição dele na lista.
  // Devolve o item.
  function itemDeDestaque(destaque, posicao) {
    return (
      <DestaqueDaEquipe
        key={destaque.id}
        destaque={destaque}
        posicao={posicao}
        folhaAberta={folha === destaque.id}
        enviando={ocupado === destaque.id}
        erro={erro.id === destaque.id ? erro.texto : ''}
        onAprovar={() => decidir(destaque.id, () => decidirDestaque({ destaqueId: destaque.id, acao: 'aprovar' }), 'Destaque aprovado: o anúncio já está no carrossel.')}
        onAbrirMotivo={() => abrirFolha(destaque.id)}
        onConfirmarMotivo={(motivo) => decidir(
          destaque.id,
          () => decidirDestaque({ destaqueId: destaque.id, acao: destaque.status === 'em_analise' ? 'recusar' : 'retirar', motivo }),
          destaque.status === 'em_analise' ? 'Destaque recusado. O comércio vai ver o motivo.' : 'Destaque retirado na hora.',
        )}
        onCancelar={() => setFolha('')}
      />
    )
  }

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · COMÉRCIO</p>
          <h1>Selos e destaques</h1>
          <p>
            {carga.pronta
              ? 'Aprove, recuse ou retire na hora. Quem pediu vê o motivo no app.'
              : 'Carregando…'}
          </p>
        </header>

        {carga.pronta ? (
          <dl className="resumo resumo--tres" aria-label="Resumo de selos e destaques">
            <div className="resumo__item entra" style={{ '--n': 0 }}>
              <dt>Pedidos de selo</dt>
              <dd>{carga.pedidos.length}</dd>
            </div>
            <div className="resumo__item entra" style={{ '--n': 1 }}>
              <dt>Destaques em análise</dt>
              <dd>{emAnalise.length}</dd>
            </div>
            <div className="resumo__item entra" style={{ '--n': 2 }}>
              <dt>Destaques ativos</dt>
              <dd>{ativos.length}</dd>
            </div>
          </dl>
        ) : null}

        {aviso ? <Alerta tipo="informacao" titulo="Feito">{aviso}</Alerta> : null}
        {carga.erro ? <Alerta tipo="erro" titulo="Não foi possível carregar">{carga.erro}</Alerta> : null}

        {/* No computador: pedidos de selo à esquerda e os destaques à direita. */}
        <div className="painel-duas-colunas">
          <QuadroDoPainel id="titulo-selos" titulo="Pedidos de selo Verificado" quantidade={carga.pronta ? carga.pedidos.length : null}>
            <p className="equipe__nota">Aprovar quer dizer "o ISAC conhece quem anuncia". Não garante o produto (RN07).</p>
            {carga.pronta && carga.pedidos.length === 0 ? <QuadroVazio>Nenhum pedido esperando.</QuadroVazio> : null}
            <ul className="fila">
              {carga.pedidos.map((pedido, posicao) => (
                <PedidoDeSelo
                  key={pedido.id}
                  pedido={pedido}
                  posicao={posicao}
                  folhaAberta={folha === pedido.id}
                  enviando={ocupado === pedido.id}
                  erro={erro.id === pedido.id ? erro.texto : ''}
                  onAprovar={() => decidir(pedido.id, () => decidirSelo({ pedidoId: pedido.id, aprovar: true }), `${pedido.nome_comercio} agora é um comércio verificado.`)}
                  onAbrirRecusa={() => abrirFolha(pedido.id)}
                  onRecusar={(motivo) => decidir(pedido.id, () => decidirSelo({ pedidoId: pedido.id, aprovar: false, motivo }), 'Pedido recusado. A pessoa vai ver o motivo.')}
                  onCancelar={() => setFolha('')}
                />
              ))}
            </ul>
          </QuadroDoPainel>

          <div className="painel-duas-colunas__direita">
            <QuadroDoPainel id="titulo-destaques-analise" titulo="Destaques em análise" quantidade={carga.pronta ? emAnalise.length : null}>
              {carga.pronta && emAnalise.length === 0 ? <QuadroVazio>Nenhum destaque esperando.</QuadroVazio> : null}
              <ul className="fila">{emAnalise.map(itemDeDestaque)}</ul>
            </QuadroDoPainel>

            <QuadroDoPainel id="titulo-destaques-ativos" titulo="Destaques ativos" quantidade={carga.pronta ? ativos.length : null}>
              {carga.pronta && ativos.length === 0 ? <QuadroVazio>Nenhum destaque ativo.</QuadroVazio> : null}
              <ul className="fila">{ativos.map(itemDeDestaque)}</ul>
            </QuadroDoPainel>
          </div>
        </div>
      </main>
    </CascaPagina>
  )
}
