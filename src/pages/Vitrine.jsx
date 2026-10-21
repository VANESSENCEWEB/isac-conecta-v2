import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import AlertaSeguranca from '../components/AlertaSeguranca.jsx'
import Cabecalho from '../components/Cabecalho.jsx'
import CardAnuncio from '../components/CardAnuncio.jsx'
import CardDestaque from '../components/CardDestaque.jsx'
import Categoria from '../components/Categoria.jsx'
import ChipFiltro from '../components/ChipFiltro.jsx'
import { IconeBusca, IconeEstrela, IconePino, IconeSeta } from '../components/Icones.jsx'
import NavegacaoInferior from '../components/NavegacaoInferior.jsx'
import Botao from '../components/Botao.jsx'
import { useFavoritos } from '../contexto/favoritos.js'
import { useSessao } from '../hooks/useSessao.js'
import { categorias, buscarCategoria } from '../dados/categorias.js'
import { listarAnunciosFalsos, listarBairros } from '../dados/anunciosFalsos.js'
import { filtrarAnuncios } from '../utils/filtrarAnuncios.js'
import './Vitrine.css'

const ORDENS = [
  { id: 'recentes', rotulo: 'Recentes' },
  { id: 'perto', rotulo: 'Mais perto' },
  { id: 'preco', rotulo: 'Menor preço' },
]

const POR_VEZ = 4
const RAIOS = [5, 10, 20]

// Lê ?estado=erro ou ?estado=carregando, para conseguir ver esses estados de propósito.
// Recebe o valor do parâmetro.
// Devolve "erro", "carregando" ou "carregando" (o normal, que passa sozinho).
function situacaoInicial(estado) {
  if (estado === 'erro') {
    return 'erro'
  }

  return 'carregando'
}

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
// Recebe o bairro escolhido (vazio vira "Perto de mim") e o raio em km, ou null.
// Devolve "Perto de mim · até 10 km".
function textoPertoDeMim(bairro, raioKm) {
  const nome = bairro || 'Perto de mim'

  if (raioKm == null) {
    return nome
  }

  return `${nome} · até ${raioKm} km`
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
// Devolve a pílula com a lista Recentes, Mais perto e Menor preço.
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

// A tela da vitrine, com dados de exemplo.
// Não recebe propriedades.
// Devolve a página inteira.
export default function Vitrine() {
  const [params, setParams] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { logado } = useSessao()
  const { alternarFavorito, estaFavorito } = useFavoritos()
  const [situacao, setSituacao] = useState(() => situacaoInicial(params.get('estado')))
  const [busca, setBusca] = useState(params.get('q') || '')
  const [buscaAplicada, setBuscaAplicada] = useState(params.get('q') || '')
  const [categoria, setCategoria] = useState('todos')
  const [bairro, setBairro] = useState('')
  const [raioKm, setRaioKm] = useState(10)
  const [ordem, setOrdem] = useState('recentes')
  const [quantidadeVisivel, setQuantidadeVisivel] = useState(POR_VEZ)
  const [painelLocal, setPainelLocal] = useState(params.get('painel') === '1')
  const painelAberto = pathname === '/buscar' || painelLocal
  const [aviso, setAviso] = useState('')
  const [indiceDestaque, setIndiceDestaque] = useState(0)
  const carrosselRef = useRef(null)
  const listaRef = useRef(null)
  const relogioCarregar = useRef(null)

  useEffect(() => {
    const relogio = window.setTimeout(() => {
      setBuscaAplicada(busca.trim())
      setQuantidadeVisivel(POR_VEZ)
    }, 400)
    return () => window.clearTimeout(relogio)
  }, [busca])

  useEffect(() => {
    const estado = new URLSearchParams(window.location.search).get('estado')

    if (estado === 'erro' || estado === 'carregando') {
      return undefined
    }

    relogioCarregar.current = window.setTimeout(() => setSituacao('pronto'), 700)
    return () => window.clearTimeout(relogioCarregar.current)
  }, [])

  const encontrados = useMemo(
    () => filtrarAnuncios(listarAnunciosFalsos(), { busca: buscaAplicada, categoria, bairro, raioKm, ordem }),
    [buscaAplicada, categoria, bairro, raioKm, ordem],
  )

  const destaques = encontrados.filter((anuncio) => anuncio.destaque && anuncio.fotos.length > 0)
  const perto = encontrados.filter((anuncio) => !anuncio.destaque)
  const visiveis = perto.slice(0, quantidadeVisivel)
  const temMais = visiveis.length < perto.length
  const vazio = situacao === 'pronto' && encontrados.length === 0

  // Tira busca, categoria, bairro e raio.
  // Não recebe argumentos.
  // Não devolve valor.
  function limparFiltros() {
    setBusca('')
    setBuscaAplicada('')
    setCategoria('todos')
    setBairro('')
    setRaioKm(null)
    setOrdem('recentes')
    setQuantidadeVisivel(POR_VEZ)
    setPainelLocal(false)
  }

  // Troca um filtro e volta a mostrar só os primeiros cards.
  // Recebe a função que grava o filtro e o valor novo.
  // Não devolve valor.
  function mudarFiltro(gravar, valor) {
    gravar(valor)
    setQuantidadeVisivel(POR_VEZ)
  }

  // Sai do estado de erro e mostra o esqueleto de novo.
  // Não recebe argumentos.
  // Não devolve valor.
  function tentarDeNovo() {
    setParams((atual) => {
      const proximo = new URLSearchParams(atual)
      proximo.delete('estado')
      return proximo
    }, { replace: true })
    setSituacao('carregando')
    window.clearTimeout(relogioCarregar.current)
    relogioCarregar.current = window.setTimeout(() => setSituacao('pronto'), 700)
  }

  // Atualiza a bolinha do carrossel conforme a rolagem.
  // Recebe o evento de scroll.
  // Não devolve valor.
  function aoRolarDestaques(evento) {
    const largura = 314
    const indice = Math.round(evento.currentTarget.scrollLeft / largura)
    setIndiceDestaque(indice)
  }

  // Fecha o painel. Em /buscar, volta para a vitrine.
  // Não recebe argumentos.
  // Não devolve valor.
  function fecharPainel() {
    setPainelLocal(false)

    if (pathname === '/buscar') {
      navigate('/')
    }
  }

  // Abre ou fecha os filtros. Fora da vitrine, o cabeçalho manda para /buscar.
  // Não recebe argumentos.
  // Não devolve valor.
  function alternarFiltros() {
    if (pathname === '/buscar') {
      navigate('/')
      return
    }

    setPainelLocal((aberto) => !aberto)
  }

  // Salva o anúncio, ou pede login quando a pessoa ainda é visitante.
  // Recebe o id do anúncio.
  // Não devolve valor.
  function aoFavoritar(id) {
    if (!logado) {
      navigate('/publicar')
      return
    }

    alternarFavorito(id)
  }

  function avisarProximaEtapa() {
    setAviso('O menu entra numa etapa seguinte.')
  }

  const chips = []

  if (buscaAplicada) {
    chips.push({ id: 'busca', texto: buscaAplicada, remover: () => setBusca('') })
  }

  if (categoria !== 'todos') {
    chips.push({
      id: 'categoria',
      texto: buscarCategoria(categoria).nome,
      remover: () => mudarFiltro(setCategoria, 'todos'),
    })
  }

  if (bairro) {
    chips.push({ id: 'bairro', texto: bairro, remover: () => mudarFiltro(setBairro, '') })
  }

  if (raioKm != null) {
    chips.push({ id: 'raio', texto: `Até ${raioKm} km`, remover: () => mudarFiltro(setRaioKm, null) })
  }

  return (
    <div className="tela">
      <div className="topo-pagina">
        <Cabecalho
          busca={busca}
          onBusca={setBusca}
          onFiltros={alternarFiltros}
          onAnunciar={() => navigate('/publicar')}
          onMenu={avisarProximaEtapa}
        />
        <NavegacaoInferior />
      </div>

      {aviso ? (
        <div className="vitrine__aviso">
          <Alerta tipo="informacao" titulo="Ainda não está nesta etapa">
            {aviso}
          </Alerta>
        </div>
      ) : null}

      {painelAberto ? (
        <PainelFiltros
          bairro={bairro}
          raioKm={raioKm}
          onBairro={(valor) => mudarFiltro(setBairro, valor)}
          onRaio={(valor) => mudarFiltro(setRaioKm, valor)}
          onFechar={fecharPainel}
        />
      ) : null}

      <main className="vitrine">
        {situacao === 'pronto' && !vazio ? (
          <VitrineCheia
            lugar={textoPertoDeMim(bairro, raioKm)}
            onAbrirLugar={() => setPainelLocal(true)}
            categoria={categoria}
            onCategoria={(valor) => mudarFiltro(setCategoria, valor)}
            destaques={destaques}
            indiceDestaque={indiceDestaque}
            carrosselRef={carrosselRef}
            onRolarDestaques={aoRolarDestaques}
            onVerTodos={() => listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            quantidade={perto.length}
            ordem={ordem}
            onOrdem={(valor) => mudarFiltro(setOrdem, valor)}
            chips={chips}
            onLimpar={limparFiltros}
            visiveis={visiveis}
            temMais={temMais}
            onVerMais={() => setQuantidadeVisivel((atual) => atual + POR_VEZ)}
            listaRef={listaRef}
            estaFavorito={estaFavorito}
            onFavoritar={aoFavoritar}
            onAviso={avisarProximaEtapa}
          />
        ) : (
          <EstadoDaLista
            situacao={situacao === 'pronto' ? 'vazio' : situacao}
            categoria={categoria}
            onCategoria={(valor) => mudarFiltro(setCategoria, valor)}
            onLimpar={limparFiltros}
            onTentar={tentarDeNovo}
          />
        )}
      </main>
    </div>
  )
}

// Painel simples de bairro e distância. A folha completa do Figma entra depois.
// Recebe o bairro, o raio e as funções de mudar e fechar.
// Devolve o painel.
function PainelFiltros({ bairro, raioKm, onBairro, onRaio, onFechar }) {
  return (
    <section className="painel-filtro" aria-label="Filtros de lugar">
      <div className="painel-filtro__topo">
        <h2>Onde buscar</h2>
        <button type="button" onClick={onFechar}>Fechar</button>
      </div>
      <p>Bairro</p>
      <div className="painel-filtro__opcoes">
        <button type="button" aria-pressed={bairro === ''} className={bairro === '' ? 'painel-filtro__opcao painel-filtro__opcao--ativa' : 'painel-filtro__opcao'} onClick={() => onBairro('')}>
          Todos
        </button>
        {listarBairros().map((nome) => (
          <button
            key={nome}
            type="button"
            aria-pressed={bairro === nome}
            className={bairro === nome ? 'painel-filtro__opcao painel-filtro__opcao--ativa' : 'painel-filtro__opcao'}
            onClick={() => onBairro(nome)}
          >
            {nome}
          </button>
        ))}
      </div>
      <p>Distância</p>
      <div className="painel-filtro__opcoes">
        {RAIOS.map((km) => (
          <button
            key={km}
            type="button"
            aria-pressed={raioKm === km}
            className={raioKm === km ? 'painel-filtro__opcao painel-filtro__opcao--ativa' : 'painel-filtro__opcao'}
            onClick={() => onRaio(km)}
          >
            Até {km} km
          </button>
        ))}
        <button
          type="button"
          aria-pressed={raioKm == null}
          className={raioKm == null ? 'painel-filtro__opcao painel-filtro__opcao--ativa' : 'painel-filtro__opcao'}
          onClick={() => onRaio(null)}
        >
          Sem limite
        </button>
      </div>
    </section>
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
  indiceDestaque,
  carrosselRef,
  onRolarDestaques,
  onVerTodos,
  quantidade,
  ordem,
  onOrdem,
  chips,
  onLimpar,
  visiveis,
  temMais,
  onVerMais,
  listaRef,
  estaFavorito,
  onFavoritar,
  onAviso,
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
              <h2>
                <span className="vitrine__estrela" aria-hidden="true">
                  <IconeEstrela />
                </span>
                Em destaque
              </h2>
              <p>Escolhas populares da sua região</p>
            </div>
            <button className="vitrine__ver-todos" type="button" onClick={onVerTodos}>
              Ver todos
              <IconeSeta />
            </button>
          </div>
          <div className="vitrine__carrossel" ref={carrosselRef} onScroll={onRolarDestaques}>
            {destaques.map((anuncio) => (
              <CardDestaque
                key={anuncio.id}
                anuncio={anuncio}
                favorito={estaFavorito(anuncio.id)}
                onFavoritar={onFavoritar}
              />
            ))}
          </div>
          <div className="vitrine__pontos" aria-hidden="true">
            {destaques.map((anuncio, indice) => (
              <span key={anuncio.id} className={indice === indiceDestaque ? 'vitrine__ponto vitrine__ponto--ativo' : 'vitrine__ponto'} />
            ))}
          </div>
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
          {visiveis.map((anuncio) => (
            <CardAnuncio
              key={anuncio.id}
              anuncio={anuncio}
              favorito={estaFavorito(anuncio.id)}
              onFavoritar={onFavoritar}
            />
          ))}
        </div>
        {temMais ? (
          <button className="vitrine__mais" type="button" onClick={onVerMais}>
            Ver mais anúncios
            <IconeSeta direcao="baixo" />
          </button>
        ) : null}
      </section>

      <footer className="vitrine__rodape">
        <p>
          Espaço comunitário do Instituto Social e Ambiental do Cabo (ISAC). Os anúncios são de responsabilidade de quem publica. Denúncias e pedidos sobre seus dados (LGPD): [e-mail do ISAC].
        </p>
        <div className="vitrine__links">
          <Link to="/termos">Termos de uso</Link>
          <Link to="/privacidade">Política de privacidade</Link>
          <button type="button" onClick={onAviso}>Fale com o ISAC</button>
        </div>
      </footer>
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
        {categorias.map((item) => (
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
// Recebe qual estado mostrar, a categoria ativa e as ações de limpar ou tentar de novo.
// Devolve esse miolo no lugar da lista.
function EstadoDaLista({ situacao, categoria, onCategoria, onLimpar, onTentar }) {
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
          <h2>Nenhum anúncio encontrado</h2>
          <p>Tente outra palavra ou tire alguns filtros para ver mais anúncios do bairro.</p>
          <Botao tipo="secundario" className="botao--largo" onClick={onLimpar}>Limpar filtros</Botao>
        </div>
      ) : null}
      {situacao === 'erro' ? (
        <div className="estado__mensagem">
          <span className="estado__icone estado__icone--erro" aria-hidden="true">!</span>
          <h2>Não foi possível carregar</h2>
          <p>Verifique sua internet e tente de novo. Se continuar, tente em alguns minutos.</p>
          <Botao tipo="primario" className="botao--largo" onClick={onTentar}>Tentar novamente</Botao>
        </div>
      ) : null}
    </div>
  )
}
