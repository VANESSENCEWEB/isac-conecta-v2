import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CascaPagina from '../../components/CascaPagina.jsx'
import { categorias } from '../../dados/categorias.js'
import GrupoAoVivo from './GrupoAoVivo.jsx'
import './Inicio.css'

const TITULO_DA_PAGINA = 'ISAC Conecta · a vitrine do bairro no Cabo de Santo Agostinho'

// Os três passos (é uma sequência de verdade, por isso tem número).
const PASSOS = [
  { titulo: 'Cole a mensagem', texto: 'A mesma que você mandou no grupo. Ou importe a conversa inteira.' },
  { titulo: 'A IA organiza', texto: 'Título, preço, categoria e bairro. E avisa quando algo parece golpe.' },
  { titulo: 'O ISAC confere', texto: 'A equipe aprova e o anúncio entra na vitrine. O contato é direto no seu WhatsApp.' },
]

// Para quem é o ISAC Conecta.
const PARA_QUEM = [
  { titulo: 'Quem procura', texto: 'Acha o que precisa por categoria e por bairro, sem rolar mil mensagens e sem estar no grupo.' },
  { titulo: 'Quem anuncia', texto: 'Publica de graça. Cola o texto, confere e pronto: quem se interessar chama no WhatsApp.' },
  { titulo: 'O comércio', texto: 'Ganha o selo Verificado e pode aparecer no topo da vitrine, a partir de R$ 30 por mês. O valor ajuda o Instituto.' },
]

// Página inicial de quem chega sem conta (/). O topo mostra o produto funcionando:
// mensagens do grupo virando anúncios. Quem já entrou vai direto para a vitrine (PaginaRaiz).
// Não recebe propriedades.
// Devolve a página.
export default function Inicio() {
  const { hash } = useLocation()

  // O título da aba do navegador (ajuda também nos resultados do Google).
  useEffect(() => {
    const anterior = document.title
    document.title = TITULO_DA_PAGINA
    return () => {
      document.title = anterior
    }
  }, [])

  // Os links "Como funciona" e "Para o comércio" do topo levam para /#parte.
  // Aqui a página rola até a parte certa (suave, a não ser que a pessoa peça menos movimento).
  // A dependência é o pedaço do endereço depois do #.
  useEffect(() => {
    const parte = hash ? document.getElementById(hash.slice(1)) : null

    if (parte) {
      const suave = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      parte.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' })
    }
  }, [hash])

  return (
    <CascaPagina variante="inicio">
      <main className="inicio">
        <section className="inicio__hero" aria-labelledby="titulo-inicio">
          <div className="inicio__hero-texto">
            <h1 id="titulo-inicio">O grupo do bairro, organizado.</h1>
            <p className="inicio__subtitulo">
              Cole a mensagem que você mandou no WhatsApp. A IA transforma em anúncio, a equipe do ISAC confere e a
              vizinhança encontra. De graça.
            </p>
            <div className="inicio__acoes">
              <Link className="botao botao--destaque" to="/cadastro?voltar=%2Fpublicar">Anunciar grátis</Link>
              <Link className="botao botao--secundario" to="/vitrine">Ver a vitrine</Link>
            </div>
            <p className="inicio__assinatura">
              Uma iniciativa do Instituto Social e Ambiental do Cabo (ISAC), em Cabo de Santo Agostinho.
            </p>
          </div>
          <div className="inicio__hero-palco">
            <GrupoAoVivo />
          </div>
        </section>

        <section id="como-funciona" className="inicio__bloco" aria-labelledby="titulo-como-funciona">
          <h2 id="titulo-como-funciona">Como funciona</h2>
          <ol className="inicio__passos">
            {PASSOS.map((passo, posicao) => (
              <li key={passo.titulo}>
                <span className="inicio__numero" aria-hidden="true">{posicao + 1}</span>
                <h3>{passo.titulo}</h3>
                <p>{passo.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="inicio__bloco" aria-labelledby="titulo-categorias-inicio">
          <h2 id="titulo-categorias-inicio">Tem de tudo na vitrine</h2>
          <ul className="inicio__categorias">
            {categorias.filter((item) => item.id !== 'todos').map((item) => (
              <li key={item.id}>
                <Link className={`inicio__categoria inicio__categoria--${item.circulo}`} to={`/vitrine?categoria=${item.id}`}>
                  {item.nome}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="para-o-comercio" className="inicio__bloco" aria-labelledby="titulo-para-quem">
          <h2 id="titulo-para-quem">Bom para o bairro inteiro</h2>
          <dl className="inicio__para-quem">
            {PARA_QUEM.map((item) => (
              <div key={item.titulo}>
                <dt>{item.titulo}</dt>
                <dd>{item.texto}</dd>
              </div>
            ))}
          </dl>
          <p className="inicio__seguranca">
            Todo anúncio passa pela equipe do ISAC antes de aparecer, e qualquer pessoa pode denunciar o que parecer errado.
          </p>
        </section>

        <section className="inicio__final" aria-labelledby="titulo-final">
          <h2 id="titulo-final">Seu anúncio pronto em menos de um minuto.</h2>
          <div className="inicio__acoes">
            <Link className="botao botao--destaque" to="/cadastro?voltar=%2Fpublicar">Criar conta grátis</Link>
            <Link className="botao botao--secundario inicio__botao-claro" to="/entrar">Já tenho conta</Link>
          </div>
        </section>

        <footer className="inicio__rodape">
          <p>ISAC Conecta, do Instituto Social e Ambiental do Cabo.</p>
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
