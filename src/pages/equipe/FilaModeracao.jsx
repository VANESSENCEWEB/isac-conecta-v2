import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeAviso, IconeCamadas } from '../../components/Icones.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { listarFila } from '../../services/moderacao.js'
import { tempoNaFila } from '../../utils/decisaoModeracao.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import './Equipe.css'

// Texto "3 anúncios esperando", no singular quando for um.
// Recebe a quantidade.
// Devolve a frase.
function textoDaFila(quantidade) {
  return quantidade === 1 ? '1 anúncio esperando' : `${quantidade} anúncios esperando`
}

// Um item da fila: título, categoria, preço, quem publicou, há quanto tempo e os avisos.
// Recebe o anúncio.
// Devolve o card, que abre a Análise.
function ItemDaFila({ anuncio }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)

  return (
    <li>
      <Link className={anuncio.alertaIa ? 'fila__item fila__item--alerta fila__card' : 'fila__item fila__card'} to={`/equipe/anuncio/${anuncio.id}`}>
        <span className="fila__miniatura">
          {anuncio.fotos[0] ? <img src={anuncio.fotos[0]} alt="" loading="lazy" /> : <span className="fila__sem-foto">Sem foto</span>}
        </span>
        <span className="fila__corpo">
          <span className="fila__topo">
            <span className={`fila__selo fila__selo--${categoria.circulo}`}>{categoria.selo}</span>
            <span className="fila__tempo">{tempoNaFila(anuncio.criadoEm)}</span>
          </span>
          <span className="fila__titulo">{anuncio.titulo}</span>
          <span className="fila__preco">
            {preco.principal}
            {preco.sufixo}
          </span>
          <span className="fila__linha">
            {anuncio.bairro} · por {anuncio.nomeAnunciante}
            {anuncio.origem === 'importado' ? ' · do grupo' : ''}
          </span>
        </span>
        {anuncio.alertaIa ? (
          <span className="fila__aviso fila__aviso--golpe">
            <IconeAviso />
            {anuncio.alertaIa}
          </span>
        ) : null}
        {anuncio.repetidos > 0 ? (
          <span className="fila__aviso fila__aviso--repetido">
            <IconeCamadas />
            {anuncio.repetidos === 1 ? 'Já existe 1 anúncio igual' : `Já existem ${anuncio.repetidos} anúncios iguais`}
          </span>
        ) : null}
      </Link>
    </li>
  )
}

// Fila de moderação (RF31): anúncios pendentes, do mais antigo para o mais novo.
// Não recebe propriedades.
// Devolve a página com a lista, ou os estados de carregando, vazio e erro.
export default function FilaModeracao() {
  const [carga, setCarga] = useState({ pronta: false, anuncios: [], erro: '' })
  const [tentativa, setTentativa] = useState(0)

  // Busca a fila ao abrir (e de novo ao tocar em "Atualizar").
  // "viva" ignora a resposta se a pessoa saiu da tela antes.
  useEffect(() => {
    let viva = true

    listarFila().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, anuncios: resultado.anuncios, erro: resultado.erro })
      }
    })

    return () => {
      viva = false
    }
  }, [tentativa])

  // Busca a fila de novo.
  // Não recebe argumentos.
  // Não devolve valor.
  function atualizar() {
    setCarga((atual) => ({ ...atual, pronta: false }))
    setTentativa((atual) => atual + 1)
  }

  const comAlerta = carga.anuncios.filter((anuncio) => anuncio.alertaIa).length

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · MODERAÇÃO</p>
          <h1>Fila de anúncios</h1>
          <p>
            {carga.pronta ? textoDaFila(carga.anuncios.length) : 'Carregando a fila…'}
            {comAlerta > 0 ? ` · ${comAlerta} com alerta da IA` : ''}
          </p>
          <Botao tipo="secundario" onClick={atualizar} desabilitado={!carga.pronta}>Atualizar</Botao>
        </header>

        {carga.erro ? (
          <Alerta tipo="erro" titulo="Não foi possível carregar a fila">
            {carga.erro}
          </Alerta>
        ) : null}

        {carga.pronta && !carga.erro && carga.anuncios.length === 0 ? (
          <div className="equipe__vazio">
            <h2>Fila vazia</h2>
            <p>Nenhum anúncio esperando decisão. Os novos aparecem aqui assim que alguém publicar.</p>
          </div>
        ) : null}

        <ul className="fila" aria-busy={!carga.pronta}>
          {carga.anuncios.map((anuncio) => (
            <ItemDaFila key={anuncio.id} anuncio={anuncio} />
          ))}
        </ul>
      </main>
    </CascaPagina>
  )
}
