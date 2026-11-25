import GaleriaFotos from '../components/GaleriaFotos.jsx'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Avatar from '../components/Avatar.jsx'
import AlertaSeguranca from '../components/AlertaSeguranca.jsx'
import Cabecalho from '../components/Cabecalho.jsx'
import CardAnuncio from '../components/CardAnuncio.jsx'
import FormDenuncia from '../components/FormDenuncia.jsx'
import {
  IconeAviso,
  IconeBandeira,
  IconeCompartilhar,
  IconeCoracao,
  IconeEstrela,
  IconePessoa,
  IconePino,
  IconeVerificado,
  IconeVoltar,
} from '../components/Icones.jsx'
import SeloWhatsapp from '../components/SeloWhatsapp.jsx'
import NavegacaoInferior from '../components/NavegacaoInferior.jsx'
import { LINK_DOS_SALVOS } from '../components/itensNavegacao.js'
import Rodape from '../components/Rodape.jsx'
import { useFavoritos } from '../contexto/favoritos.js'
import { useSessao } from '../hooks/useSessao.js'
import { buscarCategoria } from '../dados/categorias.js'
import { buscarAnuncio, buscarSemelhantes } from '../services/anuncios.js'
import { buscarWhatsappConfirmadoDoAutor } from '../services/telefone.js'
import { EXPLICACOES } from '../utils/erroDoBanco.js'
import { registrarNoHistorico } from '../utils/historicoLocal.js'
import { formatarPreco } from '../utils/formatarPreco.js'
import { formatarQuando } from '../utils/formatarQuando.js'
import { montarLinkWhatsApp } from '../utils/montarLinkWhatsApp.js'
import '../components/Botao.css'
import './Detalhe.css'

const AVISO_RESPONSABILIDADE =
  'Este anúncio é de responsabilidade de quem publica, inclusive a veracidade e a legalidade da oferta. O ISAC só disponibiliza o espaço e não participa da negociação.'

// Tela de um anúncio, lendo do banco (etapa 6).
// Não recebe propriedades: o id vem da rota /anuncio/:id.
// Devolve a página, ou um aviso se o anúncio não existir ou não estiver no ar.
export default function Detalhe() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { logado } = useSessao()
  const { alternarFavorito, estaFavorito, erroFavoritos } = useFavoritos()
  const [carga, setCarga] = useState({ id: null, anuncio: null, erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [busca, setBusca] = useState('')
  const [copia, setCopia] = useState('')

  // Busca o anúncio quando o id da rota muda (ou ao tentar de novo).
  // "viva" ignora a resposta se a pessoa já foi para outra tela.
  useEffect(() => {
    let viva = true

    buscarAnuncio(id).then((resultado) => {
      if (viva) {
        setCarga({ id, anuncio: resultado.anuncio, erro: resultado.erro, tipoErro: resultado.tipoErro || '' })
        // Guarda em "Vistos recentemente" do Perfil (só neste aparelho).
        registrarNoHistorico('vistos', resultado.anuncio)
      }
    })

    return () => {
      viva = false
    }
  }, [id, tentativa])

  // Enquanto a resposta do id atual não chega, a tela mostra "Carregando".
  const carregando = carga.id !== id
  const anuncio = carregando ? null : carga.anuncio
  const erroCarga = carregando ? '' : carga.erro

  useEffect(() => {
    const texto = busca.trim()

    if (!texto) {
      return undefined
    }

    const relogio = window.setTimeout(() => {
      navigate(`/vitrine?q=${encodeURIComponent(texto)}`)
    }, 400)

    return () => window.clearTimeout(relogio)
  }, [busca, navigate])


  // Salva um anúncio (o aberto ou um dos "semelhantes"), ou pede login quando a pessoa é visitante.
  // Recebe o id do anúncio.
  // Não devolve valor.
  function aoFavoritar(idDoAnuncio) {
    if (!idDoAnuncio) {
      return
    }

    // Visitante: mostra o convite "Entre para ver seus salvos" (e não o de publicar).
    if (!logado) {
      navigate(LINK_DOS_SALVOS)
      return
    }

    alternarFavorito(idDoAnuncio)
  }

  // Volta para a tela de onde a pessoa veio (vitrine, busca, salvos...).
  // Se ela abriu o link direto (ex.: mandaram pelo WhatsApp), não há tela anterior
  // dentro do app: aí vai para a vitrine, em vez de sair do site.
  // O React Router guarda a posição na história em "idx": 0 = primeira tela aberta.
  // Não recebe argumentos.
  // Não devolve valor.
  function voltar() {
    const posicao = window.history.state?.idx ?? 0

    if (posicao > 0) {
      navigate(-1)
      return
    }

    navigate('/vitrine')
  }

  // Compartilha o link ou copia, se o celular não tiver a folha de compartilhar.
  // Não recebe argumentos.
  // Não devolve valor.
  async function compartilhar() {
    const url = window.location.href

    if (navigator.share) {
      try {
        await navigator.share({ title: anuncio.titulo, url })
      } catch {
        // A pessoa fechou a folha. Não é um erro.
      }
      return
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopia('Link copiado.')
    } catch {
      setCopia('Não foi possível copiar o link.')
    }
  }

  return (
    <div className="tela">
      <div className="topo-pagina">
        <Cabecalho
          busca={busca}
          onBusca={setBusca}
          onFiltros={() => navigate('/buscar')}
          onAnunciar={() => navigate('/publicar')}
        />
        <NavegacaoInferior />
      </div>

      {/* Aviso quando o banco não conseguiu salvar o coração. */}
      {erroFavoritos ? (
        <div className="detalhe__aviso" role="status">
          <Alerta tipo="informacao" titulo="Aviso">
            {erroFavoritos}
          </Alerta>
        </div>
      ) : null}

      {carregando ? (
        <main className="detalhe__vazio" aria-busy="true">
          <p>Carregando o anúncio…</p>
        </main>
      ) : erroCarga ? (
        <main className="detalhe__vazio">
          <h1>{(EXPLICACOES[carga.tipoErro] || EXPLICACOES.desconhecido).titulo}</h1>
          <p>{(EXPLICACOES[carga.tipoErro] || EXPLICACOES.desconhecido).texto}</p>
          <button className="botao botao--primario" type="button" onClick={() => setTentativa((atual) => atual + 1)}>
            Tentar novamente
          </button>
        </main>
      ) : anuncio ? (
        <Conteudo
          key={anuncio.id}
          anuncio={anuncio}
          favorito={estaFavorito(anuncio.id)}
          onFavoritar={() => aoFavoritar(anuncio.id)}
          estaFavorito={estaFavorito}
          onFavoritarOutro={aoFavoritar}
          onVoltar={voltar}
          onCompartilhar={compartilhar}
          copia={copia}
        />
      ) : (
        <main className="detalhe__vazio">
          <h1>Não encontramos esse anúncio</h1>
          <p>Ele pode ter saído do ar ou o link está incompleto.</p>
          <Link to="/vitrine">Voltar para a vitrine</Link>
        </main>
      )}

      <Rodape />
    </div>
  )
}

// Miolo do detalhe: foto, preço, quem anunciou, descrição e WhatsApp.
// Recebe o anúncio e as ações da foto e do coração.
// Devolve o conteúdo.
function Conteudo({ anuncio, favorito, onFavoritar, estaFavorito, onFavoritarOutro, onVoltar, onCompartilhar, copia }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const link = montarLinkWhatsApp(anuncio.whatsapp, anuncio.titulo)
  // O mesmo botão aparece em dois lugares: embaixo do preço (computador) e na barra fixa (celular).
  // O CSS esconde um dos dois, então nunca aparecem juntos.
  const botaoWhatsApp = (
    <a
      className="botao botao--primario detalhe__whatsapp"
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => registrarNoHistorico('contatos', anuncio)}
    >
      Chamar no WhatsApp
    </a>
  )
  // Abre o formulário de denúncia dentro da página (sem trocar de tela).
  const [denunciando, setDenunciando] = useState(false)
  // Sim/não público "WhatsApp confirmado" de quem anunciou. null = ainda não sabemos
  // (carregando ou banco sem a migration 021): nesse caso o selo não aparece.
  const [whatsappConfirmado, setWhatsappConfirmado] = useState(null)

  useEffect(() => {
    let viva = true

    buscarWhatsappConfirmadoDoAutor(anuncio.autorId).then((resposta) => {
      if (viva) {
        setWhatsappConfirmado(resposta)
      }
    })

    return () => {
      viva = false
    }
  }, [anuncio.autorId])

  return (
    <main className="detalhe">
      {/* Botão "Voltar" com texto, bem à vista, acima do anúncio (10/nov).
          Antes era só uma setinha redonda em cima da foto, fácil de não ver. */}
      <div className="detalhe__topo-voltar">
        <button className="detalhe__voltar" type="button" onClick={onVoltar}>
          <IconeVoltar />
          Voltar
        </button>
      </div>

      {/* A coluna da foto tem a mesma altura da coluna de texto (no computador).
          Assim a foto fica presa ao rolar só enquanto o texto passa, e para
          antes da barra de preço, em vez de descer por cima dela. */}
      <div className="detalhe__coluna-foto">
      <section className="detalhe__galeria">
        {anuncio.fotos.length ? (
          <GaleriaFotos fotos={anuncio.fotos} titulo={`de ${anuncio.titulo}`} miniaturas />
        ) : (
          <span className={`detalhe__sem-foto detalhe__sem-foto--${categoria.circulo}`}>
            <img src={categoria.icone} alt="" width="72" height="72" />
          </span>
        )}
        <button className="detalhe__acao detalhe__acao--compartilhar" type="button" aria-label="Compartilhar" onClick={onCompartilhar}>
          <IconeCompartilhar />
        </button>
        <button
          className="detalhe__acao detalhe__acao--favorito"
          type="button"
          aria-pressed={favorito}
          aria-label={favorito ? 'Remover dos salvos' : 'Salvar anúncio'}
          onClick={onFavoritar}
        >
          <IconeCoracao preenchido={favorito} />
        </button>
      </section>
      </div>
      {/* No desktop este bloco fica na coluna da direita, ao lado da foto. */}
      <div className="detalhe__texto">
        {copia ? <p className="detalhe__copia">{copia}</p> : null}

        <section className="detalhe__resumo">
          <div className="detalhe__linha">
            <span className={`detalhe__selo detalhe__selo--${categoria.circulo}`}>{categoria.selo}</span>
            {/* Destaque pago e aprovado pela equipe (Etapa 10a). */}
            {anuncio.destaque ? (
              <span className="detalhe__selo-destaque">
                <IconeEstrela />
                Destaque
              </span>
            ) : null}
            <span className="detalhe__quando">{formatarQuando(anuncio.horasAtras)}</span>
          </div>
          <h1>{anuncio.titulo}</h1>
          <p className="detalhe__preco">
            {preco.principal}
            {preco.sufixo}
          </p>
          <p className="detalhe__meta">
            <IconePino />
            {anuncio.bairro} · {anuncio.cidade}
          </p>
          <p className="detalhe__meta">
            <IconePessoa />
            <span>Anunciado por {anuncio.apelido} · {anuncio.bairro}</span>
          </p>
          {/* Só aparece quando a equipe já confirmou o WhatsApp de quem anunciou. */}
          {whatsappConfirmado ? (
            <p className="detalhe__selos-autor">
              <SeloWhatsapp />
            </p>
          ) : null}
          {/* Só no computador: o contato fica à vista, junto do preço, sem precisar rolar */}
          <div className="detalhe__contato-topo">{botaoWhatsApp}</div>
        </section>

        <section className="detalhe__bloco">
          {anuncio.verificado ? (
            <CartaoVerificado anuncio={anuncio} />
          ) : anuncio.origem === 'importado' ? (
            <CartaoGrupo anuncio={anuncio} />
          ) : (
            <CartaoMorador anuncio={anuncio} whatsappConfirmado={whatsappConfirmado} />
          )}
        </section>

        <section className="detalhe__bloco">
          <h2>Descrição</h2>
          <p>{anuncio.descricao}</p>
          <dl className="detalhe__ficha">
            {anuncio.detalhes.map((item) => (
              <div key={item.rotulo}>
                <dt>{item.rotulo}</dt>
                <dd>{item.valor}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="detalhe__bloco detalhe__seguranca">
          <AlertaSeguranca />
          <p className="detalhe__responsabilidade">
            <IconeAviso />
            <span>{AVISO_RESPONSABILIDADE}</span>
          </p>
          {denunciando ? (
            <FormDenuncia anuncioId={anuncio.id} onFechar={() => setDenunciando(false)} />
          ) : (
            <button className="detalhe__denunciar" type="button" onClick={() => setDenunciando(true)}>
              <IconeBandeira />
              Denunciar anúncio
            </button>
          )}
        </section>
      </div>

      <Semelhantes anuncio={anuncio} estaFavorito={estaFavorito} onFavoritar={onFavoritarOutro} />

      <section className="detalhe__contato">
        <p>
          <span>Preço</span>
          <strong>
            {preco.principal}
            {preco.sufixo}
          </strong>
        </p>
        {botaoWhatsApp}
      </section>
    </main>
  )
}

// Seção "Anúncios parecidos" no fim do detalhe: mesma categoria, mesmo bairro primeiro.
// Busca sozinha quando o anúncio muda; se não houver nenhum (ou der erro), some sem barulho,
// porque a pessoa não pediu isso e o anúncio principal continua completo.
// Recebe o anúncio aberto, a função que diz se um id está salvo e a função do coração.
// Devolve a seção, ou nada.
function Semelhantes({ anuncio, estaFavorito, onFavoritar }) {
  const [estado, setEstado] = useState({ id: null, lista: [] })

  useEffect(() => {
    let viva = true

    buscarSemelhantes(anuncio).then((resultado) => {
      if (viva) {
        setEstado({ id: anuncio.id, lista: resultado.anuncios })
      }
    })

    return () => {
      viva = false
    }
  }, [anuncio])

  if (estado.id !== anuncio.id || estado.lista.length === 0) {
    return null
  }

  return (
    <section className="detalhe__semelhantes" aria-labelledby="titulo-semelhantes">
      <div className="detalhe__semelhantes-topo">
        <h2 id="titulo-semelhantes">Você também pode gostar</h2>
        <Link className="detalhe__semelhantes-ver" to={`/vitrine?categoria=${encodeURIComponent(anuncio.categoria)}`}>
          Ver mais
        </Link>
      </div>
      <div className="detalhe__semelhantes-lista">
        {estado.lista.map((outro) => (
          <CardAnuncio key={outro.id} anuncio={outro} favorito={estaFavorito(outro.id)} onFavoritar={onFavoritar} />
        ))}
      </div>
    </section>
  )
}

// Cartão do morador que publicou direto no app (não é comércio verificado nem veio do grupo).
// Diz com clareza o que o ISAC conferiu e o que não: o anúncio passou pela equipe,
// e o WhatsApp está confirmado ou não. Assim qualquer pessoa entende em quem está confiando.
// Recebe o anúncio e o sim/não do WhatsApp (null = não sabemos, aí não afirma nada).
// Devolve o cartão.
function CartaoMorador({ anuncio, whatsappConfirmado }) {
  return (
    <article className="detalhe__cartao">
      <Avatar nome={anuncio.nomeAnunciante} foto="" className="detalhe__marca detalhe__marca--grupo" />
      <div>
        <h2>{anuncio.nomeAnunciante}</h2>
        <p>Morador do bairro. Ainda não é um comércio verificado pelo ISAC.</p>
        <p>
          {whatsappConfirmado
            ? 'A equipe do ISAC confirmou que o WhatsApp é desta pessoa e revisou este anúncio antes de ele aparecer.'
            : 'A equipe do ISAC revisou este anúncio antes de ele aparecer.'}
        </p>
      </div>
    </article>
  )
}

// Cartão de quem veio do grupo e ainda não é verificado.
// Pela regra dos convites (D15), o anúncio do grupo só vai ao ar depois que o dono
// autoriza pelo link do ISAC. Por isso não existe mais o botão "Sou o autor, quero remover":
// o dono já tem conta e encerra o anúncio em "Meus anúncios", como qualquer outro.
// Quem não for o dono e achar algo errado usa o "Denunciar" desta mesma página.
// Recebe o anúncio.
// Devolve o cartão.
function CartaoGrupo({ anuncio }) {
  return (
    <article className="detalhe__cartao">
      <span className="detalhe__marca detalhe__marca--grupo" aria-hidden="true">
        <IconePessoa />
      </span>
      <div>
        <h2>Do grupo do bairro</h2>
        <p>{anuncio.textoOrigem}</p>
      </div>
    </article>
  )
}

// Cartão do comércio que o ISAC já conhece.
// Recebe o anúncio.
// Devolve o cartão com o selo "Anunciante verificado" (azul, texto branco).
function CartaoVerificado({ anuncio }) {
  return (
    <article className="detalhe__cartao">
      <Avatar nome={anuncio.nomeAnunciante} foto={anuncio.fotoAnunciante} className="detalhe__marca detalhe__marca--verificado" />
      <div>
        <div className="detalhe__nome">
          <h2>{anuncio.nomeAnunciante}</h2>
          <span className="detalhe__selo-verificado">
            <IconeVerificado />
            Anunciante verificado
          </span>
        </div>
        <p>Comércio verificado pelo ISAC desde {anuncio.desde}.</p>
        <p>O selo mostra que o ISAC conhece quem anuncia. Não garante o produto ou o serviço.</p>
      </div>
    </article>
  )
}
