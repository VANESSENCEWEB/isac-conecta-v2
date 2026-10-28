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
// Recebe o grupo, a decisão aberta neste card, se está salvando, o erro e as ações.
// Devolve o item da lista.
function GrupoDenunciado({ grupo, folhaAberta, enviando, erroServidor, onManter, onAbrirRetirar, onConfirmarRetirar, onCancelar }) {
  const { anuncio } = grupo
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const saiuDoAr = anuncio.status === 'pendente'

  return (
    <li className="denunciado">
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
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · DENÚNCIAS</p>
          <h1>Denúncias</h1>
          <p>{carga.pronta ? (total === 1 ? '1 anúncio denunciado' : `${total} anúncios denunciados`) : 'Carregando as denúncias…'}</p>
          <Botao tipo="secundario" onClick={atualizar} desabilitado={!carga.pronta}>Atualizar</Botao>
        </header>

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

        <ul className="fila" aria-busy={!carga.pronta}>
          {carga.grupos.map((grupo) => (
            <GrupoDenunciado
              key={grupo.anuncioId}
              grupo={grupo}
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
      </main>
    </CascaPagina>
  )
}
