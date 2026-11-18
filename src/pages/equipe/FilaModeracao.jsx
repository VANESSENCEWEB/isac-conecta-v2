import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Avatar from '../../components/Avatar.jsx'
import Botao from '../../components/Botao.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeAviso, IconeCamadas } from '../../components/Icones.jsx'
import { buscarCategoria, categorias } from '../../dados/categorias.js'
import { listarFila } from '../../services/moderacao.js'
import { tempoNaFila } from '../../utils/decisaoModeracao.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import './Equipe.css'

// Um item da fila: foto, categoria, título, preço, quem publicou e os avisos.
// O título abre a Análise (o cartão inteiro é clicável por ele); o nome de quem publicou
// abre a conta dessa pessoa. A foto de perfil aumenta ao passar o mouse.
// Recebe o anúncio.
// Devolve o card.
function ItemDaFila({ anuncio }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)

  return (
    <li>
      <article className={anuncio.alertaIa ? 'fila__item fila__item--alerta fila__card' : 'fila__item fila__card'}>
        <span className="fila__miniatura">
          {anuncio.fotos[0] ? <img src={anuncio.fotos[0]} alt="" loading="lazy" /> : <span className="fila__sem-foto">Sem foto</span>}
        </span>
        <div className="fila__corpo">
          <div className="fila__topo">
            <span className={`fila__selo fila__selo--${categoria.circulo}`}>{categoria.selo}</span>
            <span className="fila__tempo">{tempoNaFila(anuncio.criadoEm)}</span>
          </div>
          <h3 className="fila__titulo">
            <Link className="fila__abrir" to={`/equipe/anuncio/${anuncio.id}`}>{anuncio.titulo}</Link>
          </h3>
          <p className="fila__preco">
            {preco.principal}
            {preco.sufixo}
          </p>
          <p className="fila__linha">
            {anuncio.bairro}
            {anuncio.origem === 'importado' ? ' · do grupo' : ''}
          </p>
        </div>
        <div className="fila__autor">
          <Link className="fila__autor-link" to={`/equipe/usuarios/${anuncio.autorId}`} title={`Abrir a conta de ${anuncio.nomeAnunciante}`}>
            <Avatar nome={anuncio.nomeAnunciante} foto={anuncio.fotoAutor} className="fila__avatar" />
            <span className="fila__autor-nome">{anuncio.nomeAnunciante}</span>
          </Link>
          <span className="fila__tempo">Publicado {tempoNaFila(anuncio.criadoEm)}</span>
        </div>
        {anuncio.alertaIa ? (
          <p className="fila__aviso fila__aviso--golpe">
            <IconeAviso />
            {anuncio.alertaIa}
          </p>
        ) : null}
        {anuncio.repetidos > 0 ? (
          <p className="fila__aviso fila__aviso--repetido">
            <IconeCamadas />
            {anuncio.repetidos === 1 ? 'Já existe 1 anúncio igual' : `Já existem ${anuncio.repetidos} anúncios iguais`}
          </p>
        ) : null}
      </article>
    </li>
  )
}

// Um número do resumo do topo (painel da fila).
// Recebe o rótulo, o valor e, se quiser, uma classe de destaque.
// Devolve o bloco.
function NumeroDoResumo({ rotulo, valor, destaque = '' }) {
  return (
    <div className={`resumo__item ${destaque}`}>
      <dt>{rotulo}</dt>
      <dd>{valor}</dd>
    </div>
  )
}

// Aplica os filtros e a ordem da tela à lista.
// Recebe os anúncios, a categoria ('todos' = todas), se é só com alerta e a ordem ('antigos' ou 'recentes').
// Devolve a lista nova, sem mexer na original.
function filtrarELista(anuncios, categoria, soAlerta, ordem) {
  const lista = anuncios.filter((anuncio) => (categoria === 'todos' || anuncio.categoria === categoria) && (!soAlerta || anuncio.alertaIa))

  return lista.sort((a, b) => {
    const diferenca = new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime()
    return ordem === 'recentes' ? -diferenca : diferenca
  })
}

// Fila de moderação (RF31): anúncios pendentes, do mais antigo para o mais novo.
// Não recebe propriedades.
// Devolve a página com a lista, ou os estados de carregando, vazio e erro.
export default function FilaModeracao() {
  const [carga, setCarga] = useState({ pronta: false, anuncios: [], erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [categoria, setCategoria] = useState('todos')
  const [soAlerta, setSoAlerta] = useState(false)
  const [ordem, setOrdem] = useState('antigos')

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
  const repetidos = carga.anuncios.filter((anuncio) => anuncio.repetidos > 0).length
  const maisAntigo = carga.anuncios.length ? tempoNaFila(carga.anuncios.reduce((a, b) => (new Date(a.criadoEm) < new Date(b.criadoEm) ? a : b)).criadoEm) : '—'
  const visiveis = useMemo(() => filtrarELista(carga.anuncios, categoria, soAlerta, ordem), [carga.anuncios, categoria, soAlerta, ordem])

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · MODERAÇÃO</p>
          <h1>Fila de anúncios</h1>
          <p>Todo anúncio novo espera aqui. Abra um para conferir o texto original, a foto e decidir: aprovar, ajustar ou recusar.</p>
        </header>

        <dl className="resumo" aria-label="Resumo da fila">
          <NumeroDoResumo rotulo="Esperando" valor={carga.pronta ? carga.anuncios.length : '…'} />
          <NumeroDoResumo rotulo="Com alerta da IA" valor={carga.pronta ? comAlerta : '…'} destaque={comAlerta > 0 ? 'resumo__item--alerta' : ''} />
          <NumeroDoResumo rotulo="Com repetidos" valor={carga.pronta ? repetidos : '…'} />
          <NumeroDoResumo rotulo="Mais antigo" valor={carga.pronta ? maisAntigo : '…'} />
        </dl>

        <div className="barra-filtros">
          <div className="barra-filtros__chips" role="group" aria-label="Filtrar por categoria">
            {categorias.map((item) => (
              <button
                key={item.id}
                type="button"
                className={categoria === item.id ? 'equipe__filtro equipe__filtro--ativo' : 'equipe__filtro'}
                aria-pressed={categoria === item.id}
                onClick={() => setCategoria(item.id)}
              >
                {item.nome}
              </button>
            ))}
          </div>
          <div className="barra-filtros__opcoes">
            <label className="barra-filtros__check">
              <input type="checkbox" checked={soAlerta} onChange={(evento) => setSoAlerta(evento.target.checked)} />
              Só com alerta da IA
            </label>
            <label className="barra-filtros__ordem">
              Ordem
              <select value={ordem} onChange={(evento) => setOrdem(evento.target.value)}>
                <option value="antigos">Mais antigos primeiro</option>
                <option value="recentes">Mais recentes primeiro</option>
              </select>
            </label>
            <Botao tipo="secundario" onClick={atualizar} desabilitado={!carga.pronta}>Atualizar</Botao>
          </div>
        </div>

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

        {carga.pronta && !carga.erro && carga.anuncios.length > 0 && visiveis.length === 0 ? (
          <p className="equipe__nota">Nenhum anúncio com esses filtros.</p>
        ) : null}

        <ul className="fila" aria-busy={!carga.pronta}>
          {visiveis.map((anuncio) => (
            <ItemDaFila key={anuncio.id} anuncio={anuncio} />
          ))}
        </ul>
      </main>
    </CascaPagina>
  )
}
