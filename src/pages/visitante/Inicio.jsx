import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeEscudo, IconeLoja, IconePessoa, IconeSeta, IconeVerificado } from '../../components/Icones.jsx'
import { categorias } from '../../dados/categorias.js'
import './Inicio.css'

const TITULO_DA_PAGINA = 'ISAC Conecta · a vitrine do bairro no Cabo de Santo Agostinho'

// Os três passos do "Como funciona".
const PASSOS = [
  {
    numero: '1',
    titulo: 'Cole a mensagem do grupo',
    texto: 'Copie o anúncio que você já mandou no WhatsApp, ou importe a conversa do grupo. Não precisa preencher formulário.',
  },
  {
    numero: '2',
    titulo: 'A IA organiza para você',
    texto: 'Ela separa título, preço, categoria e bairro, e avisa se algo parece golpe. Você confere e ajusta antes de enviar.',
  },
  {
    numero: '3',
    titulo: 'A equipe do ISAC confere',
    texto: 'Todo anúncio passa pela moderação antes de aparecer. Aprovado, ele entra na vitrine e o contato vai direto pelo seu WhatsApp.',
  },
]

// Os benefícios, um para cada tipo de pessoa.
const BENEFICIOS = [
  {
    Icone: IconePessoa,
    titulo: 'Para quem procura',
    texto: 'Tudo do bairro num lugar só, por categoria e por bairro. Sem rolar mil mensagens e sem precisar estar no grupo.',
  },
  {
    Icone: IconeVerificado,
    titulo: 'Para quem anuncia',
    texto: 'Grátis. Você cola o texto, a IA monta o anúncio e quem se interessar chama você direto no WhatsApp.',
  },
  {
    Icone: IconeLoja,
    titulo: 'Para o comércio',
    texto: 'Selo Verificado do ISAC e destaque no topo da vitrine a partir de R$ 30 por mês. O valor ajuda a manter o Instituto.',
  },
  {
    Icone: IconeEscudo,
    titulo: 'Com segurança',
    texto: 'Moderação em todo anúncio, alerta de golpe, botão de denúncia e dicas para negociar com tranquilidade.',
  },
]

// Diz se a pessoa pediu menos movimento no celular (configuração de acessibilidade).
// Não recebe argumentos.
// Devolve true ou false.
function prefereMenosMovimento() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

// O vídeo do topo: a mensagem do grupo virando as categorias do app.
// Roda sozinho, sem som e em repetição. Quem pediu menos movimento vê só a imagem parada.
// Não recebe propriedades.
// Devolve o vídeo (ou a imagem).
function VideoDaCapa() {
  const [parado] = useState(prefereMenosMovimento)
  const descricao = 'Uma mensagem do grupo do bairro, "vendo fogão 4 bocas 250", ligada às seis categorias do ISAC Conecta'

  if (parado) {
    return <img className="inicio__video" src="/video/capa.jpg" alt={descricao} width="308" height="448" />
  }

  return (
    <video
      className="inicio__video"
      autoPlay
      muted
      loop
      playsInline
      poster="/video/capa.jpg"
      width="308"
      height="448"
      aria-label={descricao}
    >
      <source src="/video/capa.webm" type="video/webm" />
      <source src="/video/capa.mp4" type="video/mp4" />
    </video>
  )
}

// Página inicial de quem chega sem conta (/): explica o ISAC Conecta antes da vitrine.
// Quem já entrou na conta vai direto para a vitrine (veja PaginaRaiz).
// Não recebe propriedades.
// Devolve a página.
export default function Inicio() {
  // O título da aba do navegador (ajuda também nos resultados do Google).
  useEffect(() => {
    const anterior = document.title
    document.title = TITULO_DA_PAGINA
    return () => {
      document.title = anterior
    }
  }, [])

  return (
    <CascaPagina>
      <main className="inicio">
        <section className="inicio__hero" aria-labelledby="titulo-inicio">
          <div className="inicio__hero-texto">
            <p className="inicio__olho">Instituto ISAC · Cabo de Santo Agostinho</p>
            <h1 id="titulo-inicio">
              Do grupo do WhatsApp para a <span>vitrine do bairro</span>.
            </h1>
            <p className="inicio__subtitulo">
              Produtos, serviços, vagas, imóveis e eventos da vizinhança, organizados num lugar só. Cole a mensagem do grupo
              e a IA monta o seu anúncio. Grátis para quem procura e para quem anuncia.
            </p>
            <div className="inicio__acoes">
              <Link className="botao botao--primario" to="/vitrine">
                Ver a vitrine
                <IconeSeta />
              </Link>
              <Link className="botao botao--destaque" to="/cadastro?voltar=%2Fpublicar">Anunciar grátis</Link>
            </div>
            <p className="inicio__confianca">
              <IconeEscudo />
              Todo anúncio passa pela equipe do ISAC antes de aparecer.
            </p>
          </div>
          <div className="inicio__hero-midia">
            <VideoDaCapa />
          </div>
        </section>

        <section className="inicio__secao" aria-labelledby="titulo-como-funciona">
          <h2 id="titulo-como-funciona">Como funciona</h2>
          <ol className="inicio__passos">
            {PASSOS.map((passo) => (
              <li key={passo.numero} className="inicio__passo">
                <span className="inicio__numero" aria-hidden="true">{passo.numero}</span>
                <h3>{passo.titulo}</h3>
                <p>{passo.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="inicio__secao" aria-labelledby="titulo-categorias-inicio">
          <h2 id="titulo-categorias-inicio">O que tem na vitrine</h2>
          <ul className="inicio__categorias">
            {categorias.filter((item) => item.id !== 'todos').map((item) => (
              <li key={item.id}>
                <Link className="inicio__categoria" to={`/vitrine?categoria=${item.id}`}>
                  <span className={`inicio__categoria-circulo inicio__categoria-circulo--${item.circulo}`} aria-hidden="true">
                    <img src={item.icone} alt="" width="40" height="40" loading="lazy" />
                  </span>
                  {item.nome}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="inicio__secao" aria-labelledby="titulo-beneficios">
          <h2 id="titulo-beneficios">Bom para todo mundo do bairro</h2>
          <ul className="inicio__beneficios">
            {BENEFICIOS.map((item) => (
              <li key={item.titulo} className="inicio__beneficio">
                <span className="inicio__beneficio-icone" aria-hidden="true"><item.Icone /></span>
                <h3>{item.titulo}</h3>
                <p>{item.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="inicio__final" aria-labelledby="titulo-final">
          <h2 id="titulo-final">Seu anúncio pronto em menos de um minuto.</h2>
          <p>Crie a sua conta com o telefone, cole a mensagem e pronto: a equipe do ISAC confere e publica.</p>
          <div className="inicio__acoes">
            <Link className="botao botao--destaque" to="/cadastro?voltar=%2Fpublicar">Criar conta grátis</Link>
            <Link className="botao botao--secundario inicio__botao-claro" to="/entrar">Já tenho conta</Link>
          </div>
        </section>

        <footer className="inicio__rodape">
          <p>ISAC Conecta é uma iniciativa do Instituto Social e Ambiental do Cabo (ISAC).</p>
          <nav aria-label="Textos legais">
            <Link to="/termos">Termos de uso</Link>
            <Link to="/privacidade">Política de privacidade</Link>
            <Link to="/termo-destaque">Termo de Destaque</Link>
          </nav>
        </footer>
      </main>
    </CascaPagina>
  )
}
