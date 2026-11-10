import { useLocation, useNavigate } from 'react-router-dom'
import Botao from '../components/Botao.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { IconeCoracao, IconeEscudo, IconeMais } from '../components/Icones.jsx'
import { linkComVolta } from '../utils/destinoSeguro.js'
import CelularDoGrupo from './convite/CelularDoGrupo.jsx'
import './EntreParaPublicar.css'

// ---------- Ícones dos benefícios (mesmo traço dos outros ícones do app) ----------

// Brilho da IA ("Cole, a IA faz o resto").
// Não recebe argumentos. Devolve o desenho, sem texto para o leitor de tela.
function IconeBrilho() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M9 3.5 10.4 7.6 14.5 9 10.4 10.4 9 14.5 7.6 10.4 3.5 9 7.6 7.6 9 3.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M15 12.5v3M13.5 14h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

// Visto ("Você manda no final").
// Não recebe argumentos. Devolve o desenho.
function IconeVisto() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="m5 10.5 3.2 3.2L15 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Lupa com seta ("Ache de novo quando quiser").
// Não recebe argumentos. Devolve o desenho.
function IconeAchar() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="9" cy="9" r="5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="m12.8 12.8 3.4 3.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

// ---------- Textos de cada motivo ----------
// A tela é a mesma; muda o convite:
//   • "publicar": quem tocou em Anunciar (ou abriu outra área de quem anuncia);
//   • "salvos": quem tocou em Salvos sem ter entrado.
// Cada benefício tem título curto (negrito) e uma frase que explica.
const TEXTOS = {
  publicar: {
    olho: 'Para quem anuncia no grupo',
    titulo: 'Seu anúncio merece mais que 5 minutos de fama.',
    texto:
      'No grupo do bairro chega mensagem o dia inteiro. O seu anúncio sobe, é engolido pela conversa e some. No ISAC Conecta ele fica no ar para o bairro inteiro achar quando precisar.',
    beneficios: [
      {
        Icone: IconeBrilho,
        titulo: 'Cole, a IA faz o resto.',
        texto: 'Cole o anúncio que você já manda no WhatsApp. A IA monta o título, a categoria e o preço, sem você digitar tudo de novo.',
      },
      {
        Icone: IconeVisto,
        titulo: 'Você manda no final.',
        texto: 'Revise tudo antes de publicar. Nada vai ao ar sem o seu ok.',
      },
      {
        Icone: IconeEscudo,
        titulo: 'Conferido, de graça.',
        texto: 'A equipe do ISAC confere cada anúncio. Anunciar não custa nada.',
      },
    ],
    fecho: 'Os vizinhos já estão procurando. Falta o seu anúncio estar aqui.',
    botaoEntrar: 'Entrar e anunciar',
  },
  salvos: {
    olho: 'Para quem procura no bairro',
    titulo: 'Viu algo bom? Guarde antes que suma.',
    texto:
      'No grupo, a mensagem que você gostou se perde no meio da conversa. Com sua conta, ela fica guardada nos seus Salvos para você achar de novo quando quiser.',
    beneficios: [
      {
        Icone: IconeCoracao,
        titulo: 'Salve com um toque.',
        texto: 'Toque no coração de qualquer anúncio da vitrine.',
      },
      {
        Icone: IconeAchar,
        titulo: 'Ache de novo quando quiser.',
        texto: 'Seus salvos ficam juntos, num lugar só, no celular ou no computador.',
      },
      {
        Icone: IconeMais,
        titulo: 'Anuncie de graça também.',
        texto: 'Com a mesma conta você publica o que quiser vender ou oferecer.',
      },
    ],
    fecho: 'Leva menos de um minuto para criar a conta.',
    botaoEntrar: 'Entrar e ver meus salvos',
  },
}

// Cartão verde da tela de Salvos (no lugar do celular, que conta a história de quem anuncia).
// Não recebe argumentos. Devolve o cartão decorativo.
function CartaoSalvos() {
  return (
    <div className="entrar-publicar__cartao" aria-hidden="true">
      <span className="entrar-publicar__circulo entrar-publicar__circulo--coral" />
      <span className="entrar-publicar__circulo entrar-publicar__circulo--amarelo" />
      <p className="entrar-publicar__cartao-selo">Grátis para o bairro</p>
      <p className="entrar-publicar__cartao-chamada">Guarde o que gostou no bairro</p>
      <span className="entrar-publicar__cartao-coracao">
        <IconeCoracao />
      </span>
    </div>
  )
}

// Lista de benefícios: ícone verde, título em negrito e a explicação embaixo.
// Recebe a lista. Devolve a <ul>.
function ListaBeneficios({ beneficios }) {
  return (
    <ul className="entrar-publicar__beneficios">
      {beneficios.map(({ Icone, titulo, texto }, posicao) => (
        // A ordem (posicao) entra no CSS para cada item aparecer um pouco depois do outro.
        <li key={titulo} style={{ '--ordem': posicao }}>
          <span className="entrar-publicar__icone">
            <Icone />
          </span>
          <span>
            <strong>{titulo}</strong>
            {texto}
          </span>
        </li>
      ))}
    </ul>
  )
}

// Convite para quem tenta publicar, ver os salvos ou abrir uma área sem estar logado.
// Explica POR QUE vale entrar (o anúncio some no grupo; aqui ele fica) e leva a entrar.
// No computador: texto à esquerda e o celular animado à direita.
// No celular: o texto e os botões primeiro; a ilustração vem depois.
// Recebe motivo: "publicar" (padrão) ou "salvos".
// Entrar e Criar conta guardam a página atual: depois do login, a pessoa volta para ela.
export default function EntreParaPublicar({ motivo = 'publicar' }) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const chave = TEXTOS[motivo] ? motivo : 'publicar'
  const textos = TEXTOS[chave]
  // Página atual (ex.: "/perfil?aba=salvos"), para voltar a ela depois de entrar.
  const paginaAtual = `${pathname}${search}`

  return (
    <CascaPagina>
      <main className={`entrar-publicar entrar-publicar--${chave}`}>
        <section className="entrar-publicar__texto" aria-labelledby="entrar-publicar-titulo">
          <p className="entrar-publicar__olho">{textos.olho}</p>
          <h1 id="entrar-publicar-titulo">{textos.titulo}</h1>
          <p className="entrar-publicar__resumo">{textos.texto}</p>

          <ListaBeneficios beneficios={textos.beneficios} />

          <p className="entrar-publicar__fecho">{textos.fecho}</p>

          <div className="entrar-publicar__acoes">
            <Botao tipo="primario" icone onClick={() => navigate(linkComVolta('/entrar', paginaAtual))}>
              {textos.botaoEntrar}
            </Botao>
            <Botao tipo="secundario" onClick={() => navigate(linkComVolta('/cadastro', paginaAtual))}>
              Criar conta grátis
            </Botao>
          </div>

          <p className="entrar-publicar__nota">
            Cadastro rápido: nome, telefone, bairro e senha. Sem e-mail.{' '}
            <button type="button" className="entrar-publicar__vitrine" onClick={() => navigate('/vitrine')}>
              Só quero ver a vitrine
            </button>
          </p>
        </section>

        <div className="entrar-publicar__visual">{chave === 'publicar' ? <CelularDoGrupo /> : <CartaoSalvos />}</div>
      </main>
    </CascaPagina>
  )
}
