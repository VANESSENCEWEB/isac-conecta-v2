import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeBandeira } from '../../components/Icones.jsx'
import SeloStatus from '../../components/SeloStatus.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { listarDenunciasAbertas, resolverDenuncias } from '../../services/denuncias.js'
import { tempoNaFila } from '../../utils/decisaoModeracao.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import FolhaDecisao from './FolhaDecisao.jsx'
import './Equipe.css'

// Frase "3 denúncias (2 contas, 1 visitante)".
// Recebe o grupo de denúncias de um anúncio.
// Devolve o texto.
function resumoDoGrupo(grupo) {
  const total = grupo.total === 1 ? '1 denúncia' : `${grupo.total} denúncias`
  const partes = []

  if (grupo.contas) {
    partes.push(grupo.contas === 1 ? '1 conta' : `${grupo.contas} contas`)
  }

  if (grupo.visitantes) {
    partes.push(grupo.visitantes === 1 ? '1 visitante' : `${grupo.visitantes} visitantes`)
  }

  return `${total} (${partes.join(', ')})`
}

// O card de um anúncio denunciado: dados, motivos, o que as pessoas escreveram e as decisões.
// Recebe o grupo, a posição na lista (para a animação em sequência), a decisão aberta neste card,
// se está salvando, o erro e as ações.
// Devolve o item da lista.
function GrupoDenunciado({ grupo, posicao, folhaAberta, enviando, erroServidor, onManter, onAbrirRetirar, onConfirmarRetirar, onCancelar }) {
  const { anuncio } = grupo
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const saiuDoAr = anuncio.status === 'pendente'

  return (
    <li className="denunciado entra" style={{ '--n': Math.min(posicao, 8) }}>
      <div className="fila__topo">
        <span className={`fila__selo fila__selo--${categoria.circulo}`}>{categoria.selo}</span>
        <span className="fila__tempo">última {tempoNaFila(grupo.ultima)}</span>
      </div>

      <h2 className="fila__titulo">
        <Link to={`/equipe/anuncio/${anuncio.id}`}>{anuncio.titulo}</Link>
      </h2>
      <p className="fila__linha">
        {preco.principal}
        {preco.sufixo} · {anuncio.bairro} · por{' '}
        {anuncio.autorId ? <Link to={`/equipe/usuarios/${anuncio.autorId}`}>{anuncio.nomeAnunciante}</Link> : anuncio.nomeAnunciante}
      </p>
      <SeloStatus status={anuncio.status} />

      <p className="fila__aviso fila__aviso--golpe">
        <IconeBandeira />
        <span>
          {resumoDoGrupo(grupo)}
          {saiuDoAr ? ' · saiu do ar sozinho (3 contas, RN09)' : ''}
        </span>
      </p>

      <ul className="denunciado__motivos" aria-label="Motivos">
        {grupo.motivos.map((item) => (
          <li key={item.motivo}>
            {item.motivo} <strong>×{item.vezes}</strong>
          </li>
        ))}
      </ul>

      {grupo.detalhes.length ? (
        <div className="analise__bloco">
          <p className="analise__rotulo">O que as pessoas escreveram</p>
          {grupo.detalhes.map((texto, posicao) => (
            <blockquote key={posicao} className="analise__original">{texto}</blockquote>
          ))}
        </div>
      ) : null}

      {folhaAberta ? (
        <FolhaDecisao
          acao="retirar"
          enviando={enviando}
          erroServidor={erroServidor}
          onConfirmar={onConfirmarRetirar}
          onCancelar={onCancelar}
        />
      ) : (
        <div className="analise__decisoes">
          <Botao tipo="secundario" onClick={onManter} desabilitado={enviando}>
            {saiuDoAr ? 'Manter (volta ao ar)' : 'Manter no ar'}
          </Botao>
          <Botao tipo="perigo-contorno" onClick={onAbrirRetirar} desabilitado={enviando}>Retirar do ar</Botao>
        </div>
      )}

      {!folhaAberta && erroServidor ? (
        <Alerta tipo="erro" titulo="A decisão não foi salva">{erroServidor}</Alerta>
      ) : null}
    </li>
  )
}

// Os três números do topo da tela (painel).
// Recebe a lista de grupos de denúncias.
// Devolve o bloco de resumo: anúncios denunciados, denúncias no total e quantos saíram do ar sozinhos.
function ResumoDenuncias({ grupos }) {
  const totalDenuncias = grupos.reduce((soma, grupo) => soma + grupo.total, 0)
  const sairamDoAr = grupos.filter((grupo) => grupo.anuncio.status === 'pendente').length

  return (
    <dl className="resumo resumo--tres" aria-label="Resumo das denúncias">
      <div className="resumo__item entra" style={{ '--n': 0 }}>
        <dt>Anúncios denunciados</dt>
        <dd>{grupos.length}</dd>
      </div>
      <div className="resumo__item entra" style={{ '--n': 1 }}>
        <dt>Denúncias no total</dt>
        <dd>{totalDenuncias}</dd>
      </div>
      <div className={sairamDoAr > 0 ? 'resumo__item resumo__item--alerta entra' : 'resumo__item entra'} style={{ '--n': 2 }}>
        <dt>Saíram do ar sozinhos</dt>
        <dd>{sairamDoAr}</dd>
      </div>
    </dl>
  )
}

// Quadro de ajuda ao lado da lista (só aparece no computador): o que cada decisão faz.
// Não recebe propriedades.
// Devolve o quadro.
function GuiaDeDecisao() {
  return (
    <aside className="equipe__lateral" aria-label="Como decidir">
      <h2 className="analise__rotulo">Como decidir</h2>
      <dl className="equipe__guia">
        <div>
          <dt>Manter no ar</dt>
          <dd>Encerra as denúncias. O anúncio continua na vitrine, ou volta para ela se tinha saído sozinho.</dd>
        </div>
        <div>
          <dt>Retirar do ar</dt>
          <dd>Pede um motivo e uma mensagem. Quem anunciou lê isso em Meus anúncios.</dd>
        </div>
        <div>
          <dt>Saiu do ar sozinho</dt>
          <dd>Com denúncias de 3 contas diferentes, o anúncio sai da vitrine até a equipe decidir (RN09).</dd>
        </div>
      </dl>
    </aside>
  )
}

// Lista de denúncias da equipe (RF34): anúncios com denúncias abertas, do mais denunciado
// para o menos. A equipe decide "Manter no ar" ou "Retirar do ar" (com motivo e mensagem).
// Não recebe propriedades.
// Devolve a página.
export default function ListaDenuncias() {
  const [carga, setCarga] = useState({ pronta: false, grupos: [], erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [folha, setFolha] = useState('')        // id do anúncio com a folha "Retirar" aberta
  const [trabalhando, setTrabalhando] = useState('') // id do anúncio salvando agora
  const [erro, setErro] = useState({ id: '', texto: '' })
  const [aviso, setAviso] = useState('')

  // Busca as denúncias ao abrir e depois de cada decisão.
  useEffect(() => {
    let viva = true

    listarDenunciasAbertas().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, grupos: resultado.grupos, erro: resultado.erro })
      }
    })

    return () => {
      viva = false
    }
  }, [tentativa])

  // Grava a decisão e recarrega a lista.
  // Recebe o id do anúncio e { acao, motivo, mensagem }.
  // Não devolve valor.
  async function decidir(anuncioId, decisao) {
    setTrabalhando(anuncioId)
    setErro({ id: '', texto: '' })
    const resposta = await resolverDenuncias({ anuncioId, ...decisao })
    setTrabalhando('')

    if (resposta.erro) {
      setErro({ id: anuncioId, texto: resposta.erro })
      return
    }

    setFolha('')
    setAviso(decisao.acao === 'retirar'
      ? 'Anúncio retirado do ar. Quem anunciou vai ver o motivo em Meus anúncios.'
      : resposta.status === 'ativo' ? 'Denúncias encerradas. O anúncio voltou para a vitrine.' : 'Denúncias encerradas. O anúncio continua no ar.')
    setTentativa((atual) => atual + 1)
  }

  // Busca a lista de novo.
  // Não recebe argumentos.
  // Não devolve valor.
  function atualizar() {
    setCarga((atual) => ({ ...atual, pronta: false }))
    setAviso('')
    setTentativa((atual) => atual + 1)
  }

  const total = carga.grupos.length

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca equipe__cabeca--linha">
          <p className="equipe__olho">EQUIPE ISAC · DENÚNCIAS</p>
          <h1>Denúncias</h1>
          <p>{carga.pronta ? (total === 1 ? '1 anúncio denunciado' : `${total} anúncios denunciados`) : 'Carregando as denúncias…'}</p>
          <Botao tipo="secundario" onClick={atualizar} desabilitado={!carga.pronta}>Atualizar</Botao>
        </header>

        {carga.pronta && total > 0 ? <ResumoDenuncias grupos={carga.grupos} /> : null}

        {aviso ? <Alerta tipo="informacao" titulo="Decisão salva">{aviso}</Alerta> : null}

        {carga.erro ? (
          <Alerta tipo="erro" titulo="Não foi possível carregar as denúncias">{carga.erro}</Alerta>
        ) : null}

        {carga.pronta && !carga.erro && total === 0 ? (
          <div className="equipe__vazio">
            <h2>Nenhuma denúncia aberta</h2>
            <p>Quando alguém denunciar um anúncio, ele aparece aqui.</p>
          </div>
        ) : null}

        {/* No computador: a lista à esquerda e o guia de decisão fixo à direita. */}
        <div className="equipe__grade">
          <ul className="fila" aria-busy={!carga.pronta}>
            {carga.grupos.map((grupo, posicao) => (
              <GrupoDenunciado
                key={grupo.anuncioId}
                grupo={grupo}
                posicao={posicao}
                folhaAberta={folha === grupo.anuncioId}
                enviando={trabalhando === grupo.anuncioId}
                erroServidor={erro.id === grupo.anuncioId ? erro.texto : ''}
                onManter={() => decidir(grupo.anuncioId, { acao: 'manter' })}
                onAbrirRetirar={() => {
                  setFolha(grupo.anuncioId)
                  setErro({ id: '', texto: '' })
                }}
                onConfirmarRetirar={({ motivo, mensagem }) => decidir(grupo.anuncioId, { acao: 'retirar', motivo, mensagem })}
                onCancelar={() => setFolha('')}
              />
            ))}
          </ul>
          {total > 0 ? <GuiaDeDecisao /> : null}
        </div>
      </main>
    </CascaPagina>
  )
}
