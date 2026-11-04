import { useState } from 'react'
import { Link } from 'react-router-dom'
import { IconeCompartilhar, IconePino } from '../../components/Icones.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { baseDasFotos } from '../../lib/supabase.js'
import { caminhoSeguroDaFoto } from '../../utils/converterAnuncio.js'
import {
  linkParaCompartilhar,
  linkWhatsAppParaCompartilhar,
  mensagemDeCompartilhar,
} from '../../utils/convites.js'
import { formatarPreco } from '../../utils/formatarPreco.js'

// =============================================================================
// ACOMPANHAR O CONVITE (depois do "Publicar")
// O mesmo link /convite/CODIGO mostra:
//   • para o DONO: cada anúncio com a situação (em revisão, publicado, ajuste...),
//     o botão de compartilhar no grupo e a caixa do comércio;
//   • para OUTRA PESSOA (link compartilhado no grupo): só os anúncios já publicados.
//     Os que ainda estão em revisão aparecem só como um aviso amigável.
// O banco já manda só o que cada um pode ver (supabase/migrations/015_acompanhar_convite.sql).
// =============================================================================

// Chave do navegador que lembra o "Agora não" da caixa do comércio.
const CHAVE_CAIXA_FECHADA = 'isac:caixa-comercio-fechada'

// Texto e cor de cada situação do anúncio.
const SITUACOES = {
  em_revisao: { texto: 'Aguardando revisão do ISAC', classe: 'revisao' },
  publicado: { texto: 'Publicado na vitrine', classe: 'publicado' },
  ajuste: { texto: 'A equipe pediu um ajuste', classe: 'ajuste' },
  recusado: { texto: 'Não foi aprovado', classe: 'recusado' },
  encerrado: { texto: 'Encerrado', classe: 'encerrado' },
}

// Lê no navegador se a pessoa já fechou a caixa do comércio.
// Não recebe argumentos.
// Devolve true ou false. Se o navegador bloquear o armazenamento, mostra a caixa.
function caixaJaFechada() {
  try {
    return window.localStorage.getItem(CHAVE_CAIXA_FECHADA) === '1'
  } catch {
    return false
  }
}

// A foto do anúncio no card do convite.
// Recebe o anúncio (com foto e categoria_slug).
// Devolve a foto, ou o ícone da categoria num fundo colorido quando ainda não tem foto
// (os anúncios achados no grupo chegam só com texto; a pessoa pode pôr foto depois).
export function FotoDoConvite({ anuncio }) {
  const foto = caminhoSeguroDaFoto(anuncio.foto, baseDasFotos())
  const categoria = buscarCategoria(anuncio.categoria_slug)

  return (
    <span className={`convite-aberto__foto convite-aberto__foto--${categoria.circulo}`}>
      {foto ? <img src={foto} alt="" loading="lazy" /> : <img className="convite-aberto__icone" src={categoria.icone} alt="" />}
    </span>
  )
}

// O selo colorido da situação (o texto vai junto: não depende só da cor).
// Recebe a situação (em_revisao, publicado...).
// Devolve o selo.
function SeloDaSituacao({ situacao }) {
  const dados = SITUACOES[situacao] || SITUACOES.em_revisao

  return (
    <span className={`convite-aberto__situacao convite-aberto__situacao--${dados.classe}`}>
      <span className="convite-aberto__ponto" aria-hidden="true" />
      {dados.texto}
    </span>
  )
}

// Um anúncio na tela de acompanhamento.
// Recebe o anúncio (do banco) e se quem vê é o dono.
// Devolve o card, com o próximo passo de acordo com a situação.
function AnuncioAcompanhado({ anuncio, doDono }) {
  const preco = formatarPreco({ preco: anuncio.preco, tipoPreco: anuncio.tipo_preco })

  return (
    <li className="convite-aberto__anuncio convite-aberto__anuncio--com-foto">
      <FotoDoConvite anuncio={anuncio} />
      <div className="convite-aberto__info">
        {doDono ? <SeloDaSituacao situacao={anuncio.situacao} /> : null}
        <span className="convite-aberto__categoria">{anuncio.categoria}</span>
        <h2>{anuncio.titulo}</h2>
        <p className="convite-aberto__preco">
          {preco.principal}
          {preco.sufixo}
        </p>
        {anuncio.bairro ? (
          <p className="convite-aberto__bairro">
            <IconePino />
            {anuncio.bairro}
          </p>
        ) : null}

        {anuncio.situacao === 'publicado' ? (
          <Link className="convite-aberto__link" to={`/anuncio/${anuncio.anuncio_id}`}>Ver na vitrine</Link>
        ) : null}
        {doDono && anuncio.situacao === 'ajuste' ? (
          <Link className="convite-aberto__link" to={`/meus-anuncios/${anuncio.anuncio_id}`}>Ver o que ajustar</Link>
        ) : null}
      </div>
    </li>
  )
}

// Botão "Compartilhar no grupo do WhatsApp".
// Recebe o código do convite e a lista de anúncios.
// Devolve o link que abre o WhatsApp com a mensagem pronta (a pessoa escolhe o grupo).
function BotaoCompartilhar({ codigo, anuncios }) {
  const link = linkParaCompartilhar(window.location.origin, codigo, anuncios)
  const mensagem = mensagemDeCompartilhar({ titulo: anuncios[0]?.titulo, quantidade: anuncios.length, link })

  return (
    <a
      className="botao botao--secundario convite-aberto__compartilhar"
      href={linkWhatsAppParaCompartilhar(mensagem)}
      target="_blank"
      rel="noopener noreferrer"
    >
      <IconeCompartilhar />
      Compartilhar no grupo do WhatsApp
    </a>
  )
}

// Caixa "Tem um comércio?", com o "Agora não" que some com ela.
// Não recebe propriedades.
// Devolve a caixa, ou nada se a pessoa já fechou.
function CaixaDoComercio() {
  const [fechada, setFechada] = useState(caixaJaFechada)

  // "Agora não": esconde a caixa e lembra disso neste navegador.
  // Não recebe argumentos.
  // Não devolve valor.
  function fechar() {
    setFechada(true)

    try {
      window.localStorage.setItem(CHAVE_CAIXA_FECHADA, '1')
    } catch {
      // Sem armazenamento (aba anônima, por exemplo): a caixa só some nesta visita.
    }
  }

  if (fechada) {
    return null
  }

  return (
    <aside className="convite-aberto__comercio" aria-labelledby="titulo-caixa-comercio">
      <p className="convite-aberto__olho">PARA QUEM TEM UM COMÉRCIO</p>
      <h2 id="titulo-caixa-comercio">Venda mais com o selo Verificado</h2>
      <ul>
        <li>Selo Verificado no seu nome, que passa confiança.</li>
        <li>Seu anúncio no topo da vitrine, por R$ 15 por semana ou R$ 30 por mês.</li>
        <li>Texto do anúncio melhorado com IA (chega em breve).</li>
      </ul>
      <div className="convite-aberto__botoes">
        <Link className="botao botao--destaque" to="/negocio/selo">Quero o selo</Link>
        <button type="button" className="botao botao--secundario" onClick={fechar}>Agora não</button>
      </div>
    </aside>
  )
}

// Tela do DONO, depois de publicar.
// Recebe o convite (do banco) e o código.
// Devolve a tela com a situação de cada anúncio, o compartilhar e a caixa do comércio.
export function TelaDoDono({ convite, codigo }) {
  const anuncios = convite.anuncios || []
  const todosNoAr = anuncios.length > 0 && anuncios.every((anuncio) => anuncio.situacao === 'publicado')
  const saudacao = convite.nome ? `Oi, ${convite.nome}! ` : ''
  let titulo = `${saudacao}Recebemos ${anuncios.length > 1 ? 'seus anúncios' : 'seu anúncio'}`

  if (todosNoAr) {
    titulo = `${saudacao}${anuncios.length > 1 ? 'Seus anúncios estão' : 'Seu anúncio está'} na vitrine`
  }

  return (
    <>
      <header className="convite-aberto__cabeca">
        <p className="convite-aberto__olho">SEU ANÚNCIO NO ISAC CONECTA</p>
        <h1>{titulo}</h1>
        <p>
          {todosNoAr
            ? 'Agora a vizinhança encontra e te chama direto no seu WhatsApp.'
            : 'A equipe do ISAC confere antes de entrar na vitrine. Você pode voltar neste mesmo link para acompanhar.'}
        </p>
      </header>

      <ul className="convite-aberto__lista">
        {anuncios.map((anuncio) => (
          <AnuncioAcompanhado key={anuncio.anuncio_id} anuncio={anuncio} doDono />
        ))}
      </ul>

      <section className="convite-aberto__acoes" aria-label="Próximos passos">
        <BotaoCompartilhar codigo={codigo} anuncios={anuncios} />
        <Link className="convite-aberto__link" to="/meus-anuncios">Ver todos os meus anúncios</Link>
      </section>

      <CaixaDoComercio />
    </>
  )
}

// Tela de OUTRA PESSOA (o link foi compartilhado no grupo).
// Recebe o convite (do banco): só os anúncios publicados e quantos estão em revisão.
// Devolve a tela.
export function TelaDoVisitante({ convite }) {
  const anuncios = convite.anuncios || []
  const emRevisao = Number(convite.em_revisao) || 0

  return (
    <>
      <header className="convite-aberto__cabeca">
        <p className="convite-aberto__olho">ISAC CONECTA · A VITRINE DO BAIRRO</p>
        <h1>{anuncios.length > 0 ? 'Anúncio do bairro' : 'Este anúncio ainda não está na vitrine'}</h1>
      </header>

      {anuncios.length > 0 ? (
        <ul className="convite-aberto__lista">
          {anuncios.map((anuncio) => (
            <AnuncioAcompanhado key={anuncio.anuncio_id} anuncio={anuncio} doDono={false} />
          ))}
        </ul>
      ) : null}

      {emRevisao > 0 ? (
        <section className="convite-aberto__fim convite-aberto__fim--revisao" role="status">
          <p>
            <strong>{emRevisao > 1 ? `${emRevisao} anúncios estão sendo conferidos` : 'Um anúncio está sendo conferido'} pela equipe do ISAC.</strong>{' '}
            Todo anúncio passa por essa revisão antes de aparecer. Volte daqui a pouco por este mesmo link.
          </p>
        </section>
      ) : null}

      <Link className="botao botao--secundario convite-aberto__vitrine" to="/vitrine">Ver a vitrine do bairro</Link>
    </>
  )
}
