import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CascaPagina from '../../components/CascaPagina.jsx'
import { categorias } from '../../dados/categorias.js'
import { prefereMenosMovimento } from '../../utils/topoDoInicio.js'
import BuscaDoTopo from './BuscaDoTopo.jsx'
import GrupoAoVivo from './GrupoAoVivo.jsx'
import InicioCelular from './InicioCelular.jsx'
import VitrineFlutuante from './VitrineFlutuante.jsx'
import './Inicio.css'

const TITULO_DA_PAGINA = 'ISAC Conecta · a vitrine do bairro no Cabo de Santo Agostinho'

// Os três passos (é uma sequência de verdade, por isso tem número).
const PASSOS = [
  { titulo: 'Cole a mensagem', texto: 'A mesma que você mandou no grupo. Ou importe a conversa inteira.' },
  { titulo: 'A IA organiza', texto: 'Título, preço, categoria e bairro. E avisa quando algo parece golpe.' },
  { titulo: 'O ISAC confere', texto: 'A equipe aprova e o anúncio entra na vitrine. O contato é direto no seu WhatsApp.' },
]

// As três garantias que aparecem embaixo da busca do topo.
const GARANTIAS = ['Grátis', 'Conferido pelo ISAC', 'Contato direto no WhatsApp']

// Para quem é o ISAC Conecta.
const PARA_QUEM = [
  { titulo: 'Quem procura', texto: 'Acha o que precisa por categoria e por bairro, sem rolar mil mensagens e sem estar no grupo.' },
  { titulo: 'Quem anuncia', texto: 'Publica de graça. Cola o texto, confere e pronto: quem se interessar chama no WhatsApp.' },
  { titulo: 'O comércio', texto: 'Ganha o selo Verificado e pode aparecer no topo da vitrine, a partir de R$ 30 por mês. O valor ajuda o Instituto.' },
]

// Página inicial de quem chega sem conta (/).
// No celular, a primeira tela é a InicioCelular (busca animada, foto, categorias e botões, sem rolar).
// No computador, o topo tem a busca (o que + bairro) e os anúncios de verdade flutuando ao lado.
// O "grupo ao vivo" (mensagens virando anúncios) fica em "Como funciona".
// Quem já entrou vai direto para a vitrine (PaginaRaiz).
// Não recebe propriedades.
// Devolve a página.
export default function Inicio() {
  const { hash } = useLocation()
  const [parado] = useState(prefereMenosMovimento) // "reduzir movimento" ligado no aparelho
  const [pausado, setPausado] = useState(false) // o botão "Pausar animação"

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
        <InicioCelular />

        <section className="inicio__hero" aria-labelledby="titulo-inicio">
          <div className="inicio__hero-grade">
            <div className="inicio__hero-texto">
              <h1 id="titulo-inicio">
                <span className="inicio__marca-isac">ISAC</span> <span className="inicio__marca-conecta">Conecta</span>
              </h1>
              <p className="inicio__subtitulo">Os vizinhos do Cabo, num lugar só. Anúncio grátis e conferido pela equipe.</p>

              <BuscaDoTopo />

              <ul className="inicio__garantias">
                {GARANTIAS.map((texto) => (
                  <li key={texto}>
                    <span aria-hidden="true">✓</span> {texto}
                  </li>
                ))}
              </ul>
            </div>

            <div className="inicio__hero-palco">
              <VitrineFlutuante pausado={pausado} />
            </div>
          </div>

          <nav className="inicio__atalhos" aria-label="Categorias da vitrine">
            {categorias.map((item) => (
              <Link
                key={item.id}
                className={item.id === 'todos' ? 'inicio__atalho inicio__atalho--todos' : 'inicio__atalho'}
                to={item.id === 'todos' ? '/vitrine' : `/vitrine?categoria=${item.id}`}
              >
                <span className={`inicio__atalho-icone inicio__atalho-icone--${item.circulo}`} aria-hidden="true">
                  <img src={item.icone} alt="" width="22" height="22" />
                </span>
                {item.nome}
              </Link>
            ))}
          </nav>

          <div className="inicio__hero-rodape">
            <Link className="inicio__descer" to="/#como-funciona">
              Como funciona <span aria-hidden="true">↓</span>
            </Link>
            {parado ? null : (
              <button
                type="button"
                className="inicio__pausar"
                onClick={() => setPausado((atual) => !atual)}
                aria-pressed={pausado}
              >
                <span aria-hidden="true">{pausado ? '▶' : '❚❚'}</span>
                {pausado ? 'Continuar animação' : 'Pausar animação'}
              </button>
            )}
          </div>
        </section>

        <section id="como-funciona" className="inicio__bloco inicio__como" aria-labelledby="titulo-como-funciona">
          <div className="inicio__como-texto">
            <h2 id="titulo-como-funciona">Como funciona</h2>
            <p className="inicio__como-sub">A mensagem que você já manda no grupo vira um anúncio arrumado.</p>
            <ol className="inicio__passos">
              {PASSOS.map((passo, posicao) => (
                <li key={passo.titulo}>
                  <span className="inicio__numero" aria-hidden="true">{posicao + 1}</span>
                  <h3>{passo.titulo}</h3>
                  <p>{passo.texto}</p>
                </li>
              ))}
            </ol>
            <Link className="botao botao--destaque inicio__como-botao" to="/cadastro?voltar=%2Fpublicar">Anunciar grátis</Link>
          </div>
          <div className="inicio__como-palco">
            <GrupoAoVivo />
          </div>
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
