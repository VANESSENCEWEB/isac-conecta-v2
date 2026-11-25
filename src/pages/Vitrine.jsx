import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import AlertaSeguranca from '../components/AlertaSeguranca.jsx'
import Cabecalho from '../components/Cabecalho.jsx'
import CardAnuncio from '../components/CardAnuncio.jsx'
import CardSeuAnuncio from '../components/CardSeuAnuncio.jsx'
import CarrosselDestaque from '../components/CarrosselDestaque.jsx'
import FolhaFiltros from '../components/FolhaFiltros.jsx'
import Categoria from '../components/Categoria.jsx'
import ChipFiltro from '../components/ChipFiltro.jsx'
import { IconeBusca, IconeEstrela, IconePino, IconeSeta } from '../components/Icones.jsx'
import NavegacaoInferior from '../components/NavegacaoInferior.jsx'
import { LINK_DOS_SALVOS } from '../components/itensNavegacao.js'
import Rodape from '../components/Rodape.jsx'
import Botao from '../components/Botao.jsx'
import { useFavoritos } from '../contexto/favoritos.js'
import { useCategoriasLigadas } from '../hooks/useCategoriasLigadas.js'
import { useSessao } from '../hooks/useSessao.js'
import { categorias, buscarCategoria } from '../dados/categorias.js'
import { buscarAnuncios, buscarDestaques, listarBairros } from '../services/anuncios.js'
import { filtrarLigadas } from '../utils/categoriasLigadas.js'
import { EXPLICACOES } from '../utils/erroDoBanco.js'
import { textoDaListaVazia } from '../utils/listaVazia.js'
import { bairroLimpo } from '../utils/topoDoInicio.js'
import './Vitrine.css'

// "Mais perto" volta quando entrar o "Perto de mim" (localização da pessoa).
// Hoje os anúncios ainda não guardam a distância.
// Em que lugar da lista entra o card "O próximo pode ser o seu" (depois do 3º anúncio).
const POSICAO_DO_CONVITE = 3

const ORDENS = [
  { id: 'recentes', rotulo: 'Recentes' },
  { id: 'preco', rotulo: 'Menor preço' },
]

// Texto "8 anúncios encontrados", no singular quando for um.
// Recebe a quantidade.
// Devolve a frase.
function textoDaContagem(quantidade) {
  if (quantidade === 1) {
    return '1 anúncio encontrado'
  }

  return `${quantidade} anúncios encontrados`
}

// Monta a linha de lugar da apresentação.
// Recebe o bairro escolhido (vazio quer dizer todos).
// Devolve "Vila Social" ou "Todos os bairros".
function textoDoLugar(bairro) {
  return bairro || 'Todos os bairros'
}

// Junta a página nova na lista, sem repetir anúncio
// (se alguém publicou enquanto a pessoa via, um anúncio pode "pular" de página).
// Recebe a lista atual e a página nova.
// Devolve a lista junta.
function juntarSemRepetir(atual, novos) {
  const vistos = new Set(atual.map((anuncio) => anuncio.id))
  return [...atual, ...novos.filter((anuncio) => !vistos.has(anuncio.id))]
}

// Ícone de três tracinhos, ao lado do nome da ordem.
// Não recebe argumentos.
// Devolve o desenho, sem texto para o leitor de tela.
function IconeOrdenar() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2.5 4h11M4.5 8h7M6.5 12h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

// Escolhe a ordem da lista. No Figma é uma pílula, não três botões.
// Recebe a ordem atual e a função que grava a próxima.
// Devolve a pílula com a lista Recentes e Menor preço.
function SeletorOrdem({ ordem, onOrdem }) {
  return (
    <label className="vitrine__ordenar">
      <span className="vitrine__ordenar-icone" aria-hidden="true">
        <IconeOrdenar />
      </span>
      <select aria-label="Ordenar anúncios" value={ordem} onChange={(evento) => onOrdem(evento.target.value)}>
        {ORDENS.map((item) => (
          <option key={item.id} value={item.id}>{item.rotulo}</option>
        ))}
      </select>
      <IconeSeta direcao="baixo" />
    </label>
  )
}

// Três cards cinza, enquanto a lista não chegou.
// Não recebe argumentos.
// Devolve o esqueleto.
function EsqueletoLista() {
  return (
    <div className="esqueleto" aria-hidden="true">
      {[0, 1, 2].map((indice) => (
        <div className="esqueleto__card" key={indice}>
          <span className="esqueleto__foto" />
          <span className="esqueleto__linhas">
            <span className="esqueleto__linha esqueleto__linha--curta" />
            <span className="esqueleto__linha" />
            <span className="esqueleto__linha esqueleto__linha--media" />
            <span className="esqueleto__linha esqueleto__linha--longa" />
          </span>
        </div>
      ))}
    </div>
  )
}

// A tela da vitrine, lendo os anúncios do banco (etapa 6).
// Não recebe propriedades.
// Devolve a página inteira.
export default function Vitrine() {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { logado } = useSessao()
  const { alternarFavorito, estaFavorito, erroFavoritos } = useFavoritos()

  // Filtros que a pessoa escolhe
  const [busca, setBusca] = useState(params.get('q') || '')
  const [buscaAplicada, setBuscaAplicada] = useState(params.get('q') || '')
  // A página inicial manda /vitrine?categoria=servicos: a vitrine já abre filtrada.
  const [categoria, setCategoria] = useState(() => {
    const pedida = params.get('categoria')
    return categorias.some((item) => item.id === pedida) ? pedida : 'todos'
  })
  // O topo da página inicial manda /vitrine?bairro=Gaibu: a vitrine já abre no bairro escolhido.
  const [bairro, setBairro] = useState(() => bairroLimpo(params.get('bairro')))
  // A folha de Filtros da página inicial pode mandar ?ordem=preco.
  const [ordem, setOrdem] = useState(() => (ORDENS.some((item) => item.id === params.get('ordem')) ? params.get('ordem') : 'recentes'))

  // O que veio do banco. "chave" diz de quais filtros é esta resposta:
  // se a chave for diferente dos filtros da tela, a resposta nova ainda não chegou.
  const [resposta, setResposta] = useState({
    chave: '',
    erro: false,
    tipoErro: '',
    codigoErro: '',
    lista: [],
    destaques: [],
    total: 0,
    temMais: false,
    pagina: 0,
  })
  const [carregandoMais, setCarregandoMais] = useState(false)
  const [bairros, setBairros] = useState([])
  const [tentativa, setTentativa] = useState(0)

  const [painelLocal, setPainelLocal] = useState(params.get('painel') === '1')
  const painelAberto = pathname === '/buscar' || painelLocal
  const [aviso, setAviso] = useState('')
  const listaRef = useRef(null)

  // Espera a pessoa parar de digitar (0,4 s) antes de buscar no banco.
  useEffect(() => {
    const relogio = window.setTimeout(() => setBuscaAplicada(busca.trim()), 400)
    return () => window.clearTimeout(relogio)
  }, [busca])

  // A "chave" junta os filtros atuais num texto só.
  const chave = JSON.stringify([buscaAplicada, categoria, bairro, ordem, tentativa])
  let situacao = 'pronto'

  if (resposta.chave !== chave) {
    situacao = 'carregando'
  } else if (resposta.erro) {
    situacao = 'erro'
  }

  const { lista, destaques, total, temMais, pagina } = resposta

  // Busca a primeira página e os destaques sempre que um filtro muda.
  // Se uma resposta antiga chegar depois de uma nova, ela é ignorada,
  // porque a tela só usa a resposta com a chave dos filtros atuais.
  useEffect(() => {
    let viva = true
    const filtros = { busca: buscaAplicada, categoria, bairro }
    const chaveDoPedido = JSON.stringify([buscaAplicada, categoria, bairro, ordem, tentativa])

    Promise.all([buscarAnuncios({ ...filtros, ordem, pagina: 0 }), buscarDestaques(filtros)]).then(
      ([resultadoLista, resultadoDestaques]) => {
        if (!viva) {
          return
        }

        setResposta({
          chave: chaveDoPedido,
          erro: Boolean(resultadoLista.erro),
          tipoErro: resultadoLista.tipoErro || '',
          codigoErro: resultadoLista.codigoErro || '',
          lista: resultadoLista.anuncios,
          destaques: resultadoDestaques.anuncios,
          total: resultadoLista.total,
          temMais: resultadoLista.temMais,
          pagina: 0,
        })
      },
    )

    return () => {
      viva = false
    }
  }, [buscaAplicada, categoria, bairro, ordem, tentativa])

  // Carrega os bairros do painel uma vez só.
  useEffect(() => {
    let viva = true

    listarBairros().then((resultado) => {
      if (viva) {
        setBairros(resultado.bairros)
      }
    })

    return () => {
      viva = false
    }
  }, [])

  const vazio = situacao === 'pronto' && lista.length === 0 && destaques.length === 0

  // Busca os próximos 20 e junta no fim da lista.
  // Não recebe argumentos.
  // Não devolve valor.
  async function verMais() {
    if (carregandoMais || !temMais) {
      return
    }

    const chaveDoPedido = chave
    const proxima = pagina + 1
    setCarregandoMais(true)

    const resultado = await buscarAnuncios({ busca: buscaAplicada, categoria, bairro, ordem, pagina: proxima })

    setCarregandoMais(false)

    if (resultado.erro) {
      setAviso('Não foi possível carregar mais anúncios. Tente de novo.')
      return
    }

    // Só junta se a pessoa não trocou o filtro enquanto carregava.
    setResposta((atual) => {
      if (atual.chave !== chaveDoPedido) {
        return atual
      }

      return {
        ...atual,
        lista: juntarSemRepetir(atual.lista, resultado.anuncios),
        temMais: resultado.temMais,
        pagina: proxima,
      }
    })
  }

  // Tira busca, categoria e bairro.
  // Não recebe argumentos.
  // Não devolve valor.
  function limparFiltros() {
    setBusca('')
    setBuscaAplicada('')
    setCategoria('todos')
    setBairro('')
    setOrdem('recentes')
    setPainelLocal(false)
  }

  // Busca de novo depois de um erro.
  // Não recebe argumentos.
  // Não devolve valor.
  function tentarDeNovo() {
    setTentativa((atual) => atual + 1)
  }

  // Fecha o painel. Em /buscar, volta para a vitrine.
  // Não recebe argumentos.
  // Não devolve valor.
  // (useCallback: a folha de Filtros recebe sempre a mesma função.)
  const fecharPainel = useCallback(() => {
    setPainelLocal(false)

    if (pathname === '/buscar') {
      navigate('/vitrine')
    }
  }, [pathname, navigate])

  // Aplica o que a pessoa escolheu na folha de Filtros e fecha.
  // Recebe { busca, categoria, bairro, ordem }.
  // Não devolve valor.
  function aplicarFiltros(filtros) {
    // A palavra-chave vale na hora (sem esperar os 0,4 s da digitação no topo).
    setBusca(filtros.busca)
    setBuscaAplicada(filtros.busca.trim())
    setCategoria(filtros.categoria)
    setBairro(filtros.bairro)
    setOrdem(filtros.ordem)
    fecharPainel()
  }

  // Abre ou fecha os filtros. Fora da vitrine, o cabeçalho manda para /buscar.
  // Não recebe argumentos.
  // Não devolve valor.
  function alternarFiltros() {
    if (pathname === '/buscar') {
      navigate('/vitrine')
      return
    }

    setPainelLocal((aberto) => !aberto)
  }

  // Salva o anúncio, ou mostra o convite "Entre para ver seus salvos" quando a pessoa ainda é visitante.
  // Recebe o id do anúncio.
  // Não devolve valor.
  function aoFavoritar(id) {
    if (!logado) {
      navigate(LINK_DOS_SALVOS)
      return
    }

    alternarFavorito(id)
  }

  const chips = []

  if (buscaAplicada) {
    chips.push({ id: 'busca', texto: buscaAplicada, remover: () => setBusca('') })
  }

  if (categoria !== 'todos') {
    chips.push({
      id: 'categoria',
      texto: buscarCategoria(categoria).nome,
      remover: () => setCategoria('todos'),
    })
  }

  if (bairro) {
    chips.push({ id: 'bairro', texto: bairro, remover: () => setBairro('') })
  }

  const textoDoAviso = aviso || erroFavoritos

  return (
    <div className="tela">
      <div className="topo-pagina">
        <Cabecalho
          busca={busca}
          onBusca={setBusca}
          onFiltros={alternarFiltros}
          onAnunciar={() => navigate('/publicar')}
        />
        <NavegacaoInferior />
      </div>

      {textoDoAviso ? (
        <div className="vitrine__aviso" role="status">
          <Alerta tipo="informacao" titulo="Aviso">
            {textoDoAviso}
          </Alerta>
        </div>
      ) : null}

      <FolhaFiltros
        aberto={painelAberto}
        valores={{ busca, categoria, bairro, ordem }}
        bairros={bairros}
        onAplicar={aplicarFiltros}
        onFechar={fecharPainel}
      />

      <main className="vitrine" aria-busy={situacao === 'carregando'}>
        {situacao === 'pronto' && !vazio ? (
          <VitrineCheia
            lugar={textoDoLugar(bairro)}
            onAbrirLugar={() => setPainelLocal(true)}
            categoria={categoria}
            onCategoria={setCategoria}
            destaques={destaques}
            onVerTodos={() => listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            quantidade={total}
            ordem={ordem}
            onOrdem={setOrdem}
            chips={chips}
            onLimpar={limparFiltros}
            visiveis={lista}
            temMais={temMais}
            carregandoMais={carregandoMais}
            onVerMais={verMais}
            listaRef={listaRef}
            estaFavorito={estaFavorito}
            onFavoritar={aoFavoritar}
          />
        ) : (
          <EstadoDaLista
            situacao={situacao === 'pronto' ? 'vazio' : situacao}
            categoria={categoria}
            onCategoria={setCategoria}
            busca={buscaAplicada}
            bairro={bairro}
            onLimpar={limparFiltros}
            onTentar={tentarDeNovo}
            tipoErro={resposta.tipoErro}
            codigoErro={resposta.codigoErro}
          />
        )}
      </main>

      <Rodape />
    </div>
  )
}

// A vitrine com a apresentação, os destaques e a lista.
// Recebe os dados já filtrados e as ações.
// Devolve o miolo da página.
function VitrineCheia({
  lugar,
  onAbrirLugar,
  categoria,
  onCategoria,
  destaques,
  onVerTodos,
  quantidade,
  ordem,
  onOrdem,
  chips,
  onLimpar,
  visiveis,
  temMais,
  carregandoMais,
  onVerMais,
  listaRef,
  estaFavorito,
  onFavoritar,
}) {
  return (
    <>
      <section className="vitrine__apresentacao">
        <p className="vitrine__olho">
          <span className="vitrine__traco" aria-hidden="true" />
          Classificados do bairro
        </p>
        <h1 className="vitrine__titulo">
          Encontre o que precisa <span>perto de você</span>
        </h1>
        <p className="vitrine__resumo">
          Produtos, serviços, vagas e eventos do bairro, organizados num lugar só.
        </p>
        <div className="vitrine__local">
          <p>
            <span className="vitrine__pino" aria-hidden="true">
              <IconePino />
            </span>
            {lugar}
          </p>
          <button type="button" onClick={onAbrirLugar}>Alterar</button>
        </div>
      </section>

      <FaixaCategorias categoria={categoria} onCategoria={onCategoria} />

      {destaques.length > 0 ? (
        <section className="vitrine__bloco vitrine__bloco--destaque" aria-label="Em destaque">
          <div className="vitrine__cabeca">
            <div className="vitrine__cabeca-texto">
              <h2 className="vitrine__titulo-destaque">
                {/* Medalha dourada com brilho (só enfeite, o leitor de tela lê "Em destaque"). */}
                <span className="vitrine__estrela" aria-hidden="true">
                  <IconeEstrela />
                </span>
                <span className="vitrine__marca-texto">Em destaque</span>
              </h2>
              <p>Escolhas populares da sua região</p>
            </div>
            <button className="vitrine__ver-todos" type="button" onClick={onVerTodos}>
              Ver todos
              <IconeSeta />
            </button>
          </div>
          <CarrosselDestaque anuncios={destaques} estaFavorito={estaFavorito} onFavoritar={onFavoritar} />
        </section>
      ) : null}

      <div className="vitrine__faixa">
        <AlertaSeguranca />
      </div>

      <section className="vitrine__bloco" ref={listaRef} aria-label="Perto de você">
        <div className="vitrine__cabeca">
          <div className="vitrine__cabeca-texto">
            <h2>Perto de você</h2>
            <p>{textoDaContagem(quantidade)}</p>
          </div>
          <SeletorOrdem ordem={ordem} onOrdem={onOrdem} />
        </div>
        {chips.length > 0 ? (
          <div className="vitrine__chips">
            {chips.map((chip) => (
              <ChipFiltro key={chip.id} onRemover={chip.remover}>{chip.texto}</ChipFiltro>
            ))}
            <button className="vitrine__limpar" type="button" onClick={onLimpar}>Limpar</button>
          </div>
        ) : null}
        <div className="vitrine__lista">
          {visiveis.map((anuncio, posicao) => (
            <Fragment key={anuncio.id}>
              <CardAnuncio anuncio={anuncio} favorito={estaFavorito(anuncio.id)} onFavoritar={onFavoritar} />
              {/* Depois do 3º anúncio, o convite "O próximo pode ser o seu". */}
              {posicao === POSICAO_DO_CONVITE - 1 ? <CardSeuAnuncio /> : null}
            </Fragment>
          ))}
          {/* Lista curta (menos de 3): o convite vai no fim. */}
          {visiveis.length > 0 && visiveis.length < POSICAO_DO_CONVITE ? <CardSeuAnuncio /> : null}
        </div>
        {temMais ? (
          <button className="vitrine__mais" type="button" onClick={onVerMais} disabled={carregandoMais}>
            {carregandoMais ? 'Carregando…' : 'Ver mais anúncios'}
            {carregandoMais ? null : <IconeSeta direcao="baixo" />}
          </button>
        ) : null}
      </section>

    </>
  )
}

// Faixa horizontal das categorias, com setas só quando ainda há o que rolar.
// Recebe a categoria ativa e o que fazer ao escolher uma.
// Devolve a faixa.
function FaixaCategorias({ categoria, onCategoria }) {
  const faixaRef = useRef(null)
  const [podeEsquerda, setPodeEsquerda] = useState(false)
  const [podeDireita, setPodeDireita] = useState(true)
  // Só as categorias que a equipe deixou ligadas, na ordem dela (Etapa 9c).
  const ligadas = useCategoriasLigadas()
  const lista = filtrarLigadas(categorias, ligadas, categoria)

  // Atualiza quais setas aparecem, para a da esquerda não cobrir "Todos" no começo.
  // Não recebe argumentos.
  // Não devolve valor.
  function atualizarSetas() {
    const faixa = faixaRef.current

    if (!faixa) {
      return
    }

    setPodeEsquerda(faixa.scrollLeft > 8)
    setPodeDireita(faixa.scrollLeft + faixa.clientWidth < faixa.scrollWidth - 8)
  }

  // Mede a faixa depois que ela é desenhada e de novo se a janela muda de tamanho.
  // Assim a seta da direita some quando todas as categorias cabem na tela.
  useEffect(() => {
    const faixa = faixaRef.current

    if (!faixa) {
      return undefined
    }

    const quadro = window.requestAnimationFrame(atualizarSetas)
    const observador = new ResizeObserver(() => {
      window.requestAnimationFrame(atualizarSetas)
    })

    observador.observe(faixa)
    window.addEventListener('resize', atualizarSetas)

    return () => {
      window.cancelAnimationFrame(quadro)
      observador.disconnect()
      window.removeEventListener('resize', atualizarSetas)
    }
  }, [])

  // Move a faixa para o lado.
  // Recebe -1 (esquerda) ou 1 (direita).
  // Não devolve valor.
  function rolar(direcao) {
    faixaRef.current?.scrollBy({ left: direcao * 180, behavior: 'smooth' })
  }

  return (
    <section className="vitrine__categorias" aria-label="Categorias">
      <div className="vitrine__faixa-categorias" role="tablist" ref={faixaRef} onScroll={atualizarSetas}>
        {lista.map((item) => (
          <Categoria
            key={item.id}
            nome={item.nome}
            icone={item.icone}
            circulo={item.circulo}
            ativa={categoria === item.id}
            onClick={() => onCategoria(item.id)}
          />
        ))}
      </div>
      {podeEsquerda ? (
        <button className="vitrine__seta vitrine__seta--esquerda" type="button" aria-label="Categorias anteriores" onClick={() => rolar(-1)}>
          <IconeSeta direcao="esquerda" />
        </button>
      ) : null}
      {podeDireita ? (
        <button className="vitrine__seta vitrine__seta--direita" type="button" aria-label="Próximas categorias" onClick={() => rolar(1)}>
          <IconeSeta />
        </button>
      ) : null}
    </section>
  )
}

// Carregando, nenhum resultado ou erro.
// Recebe qual estado mostrar, a categoria ativa, a busca e o bairro aplicados
// (para escolher o texto da lista vazia), as ações de limpar ou tentar de novo
// e, no erro, o tipo do problema (para explicar a causa) e o código do banco.
// Devolve esse miolo no lugar da lista.
function EstadoDaLista({
  situacao,
  categoria,
  onCategoria,
  busca = '',
  bairro = '',
  onLimpar,
  onTentar,
  tipoErro = '',
  codigoErro = '',
}) {
  const explicacao = EXPLICACOES[tipoErro] || EXPLICACOES.desconhecido
  const vazia = textoDaListaVazia({ busca, nomeCategoria: buscarCategoria(categoria).nome, bairro })

  return (
    <div className="estado">
      <h1 className="vitrine__titulo">O que o bairro tem hoje?</h1>
      <FaixaCategorias categoria={categoria} onCategoria={onCategoria} />
      {situacao === 'carregando' ? <EsqueletoLista /> : null}
      {situacao === 'vazio' ? (
        <div className="estado__mensagem">
          <span className="estado__icone estado__icone--vazio" aria-hidden="true">
            <IconeBusca />
          </span>
          <h2>{vazia.titulo}</h2>
          <p>{vazia.texto}</p>
          {/* Categoria vazia: convida a publicar. Quem não entrou é levado ao cadastro pela própria rota /publicar. */}
          {vazia.convidaPublicar ? (
            <Link className="botao botao--destaque botao--largo" to="/publicar">Anunciar grátis</Link>
          ) : null}
          {vazia.mostraLimpar ? (
            <Botao tipo="secundario" className="botao--largo" onClick={onLimpar}>Limpar filtros</Botao>
          ) : null}
        </div>
      ) : null}
      {situacao === 'erro' ? (
        <div className="estado__mensagem">
          <span className="estado__icone estado__icone--erro" aria-hidden="true">!</span>
          <h2>{explicacao.titulo}</h2>
          <p>{explicacao.texto}</p>
          {codigoErro ? <p className="estado__codigo">Código do erro: {codigoErro}</p> : null}
          <Botao tipo="primario" className="botao--largo" onClick={onTentar}>Tentar novamente</Botao>
        </div>
      ) : null}
    </div>
  )
}
