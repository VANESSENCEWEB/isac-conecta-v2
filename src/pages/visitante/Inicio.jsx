import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CascaPagina from '../../components/CascaPagina.jsx'
import { useTelaLarga } from '../../hooks/useTelaLarga.js'
import { categorias } from '../../dados/categorias.js'
import { prefereMenosMovimento } from '../../utils/topoDoInicio.js'
import BuscaDoTopo from './BuscaDoTopo.jsx'
import GrupoAoVivo from './GrupoAoVivo.jsx'
import InicioCelular from './InicioCelular.jsx'
import PassosComoFunciona from './PassosComoFunciona.jsx'
import PerguntasFrequentes from './PerguntasFrequentes.jsx'
import VitrineFlutuante from './VitrineFlutuante.jsx'
import './Inicio.css'

const TITULO_DA_PAGINA = 'ISAC Conecta · a vitrine do bairro no Cabo de Santo Agostinho'

// Os motivos da chamada final (por que criar a conta agora).
const MOTIVOS = ['Grátis para anunciar e para procurar', 'Conferido pela equipe do ISAC', 'Contato direto no seu WhatsApp']

// As três garantias que aparecem embaixo da busca do topo.
const GARANTIAS = ['Grátis', 'Conferido pelo ISAC', 'Contato direto no WhatsApp']

// Para quem é o ISAC Conecta. Cada cartão tem uma foto do bairro e um ícone 3D da categoria.
// "link" leva para a parte do site daquele público.
const PARA_QUEM = [
  {
    titulo: 'Quem procura',
    texto: 'Acha o que precisa por categoria e por bairro, sem rolar mil mensagens e sem estar no grupo.',
    foto: '/fotos/feira.jpg',
    icone: '/icones/produtos.png',
    link: { rotulo: 'Ver a vitrine', para: '/vitrine' },
  },
  {
    titulo: 'Quem anuncia',
    texto: 'Publica de graça. Cola o texto, confere e pronto: quem se interessar chama no WhatsApp.',
    foto: '/fotos/geladeira.jpg',
    icone: '/icones/servicos.png',
    link: { rotulo: 'Anunciar grátis', para: '/cadastro?voltar=%2Fpublicar' },
  },
  {
    titulo: 'O comércio',
    texto: 'Ganha o selo Verificado e pode aparecer no topo da vitrine: R$ 15 por semana ou R$ 30 por mês. O valor ajuda o Instituto.',
    foto: '/fotos/vaga.jpg',
    icone: '/icones/comunitario.png',
    link: { rotulo: 'Conhecer os planos', para: '/termo-destaque' },
  },
]

// Escudo com o ✓: a faixa "todo anúncio passa pela equipe".
function IconeEscudoConferido() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3 5 6v5.5c0 4.3 3 7.9 7 9.5 4-1.6 7-5.2 7-9.5V6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m8.8 12.2 2.2 2.2 4.3-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Página inicial de quem chega sem conta (/).
// No celular, a primeira tela é a InicioCelular (busca animada, foto, categorias e botões, sem rolar).
// No computador, o topo tem o mesmo texto do celular, a busca animada (o que + bairro)
// e os anúncios de verdade flutuando ao lado.
// O "grupo ao vivo" (mensagens virando anúncios) fica em "Como funciona", ao lado dos passos.
// Depois: para quem é, perguntas frequentes e a chamada final. O rodapé vem da CascaPagina.
// Quem já entrou vai direto para a vitrine (PaginaRaiz).
// Não recebe propriedades.
// Devolve a página.
export default function Inicio() {
  const { hash } = useLocation()
  const [parado] = useState(prefereMenosMovimento) // "reduzir movimento" ligado no aparelho
  const [pausado, setPausado] = useState(false) // o botão "Pausar animação"
  const telaLarga = useTelaLarga() // monta só um topo: celular ou computador (um H1 só na página)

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
        {/* Celular e computador têm topos diferentes; só um é montado por vez. */}
        {telaLarga ? (
          <section className="inicio__hero" aria-labelledby="titulo-inicio">
            <div className="inicio__hero-grade">
              <div className="inicio__hero-texto">
                {/* O mesmo texto do topo do celular (InicioCelular), em tamanho de computador. */}
                <p className="inicio__sobretitulo">
                  <span aria-hidden="true" /> Classificados do bairro · Cabo de Santo Agostinho
                </p>
                <h1 id="titulo-inicio">
                  No grupo, seu anúncio some. <span className="inicio__marca-conecta">Aqui, ele fica.</span>
                </h1>
                <p className="inicio__subtitulo">
                  Descubra produtos, serviços, imóveis e vagas. Tudo pertinho de você, anúncio grátis e conferido pela equipe do ISAC.
                </p>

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
        ) : (
          <InicioCelular />
        )}

        <section id="como-funciona" className="inicio__bloco inicio__como" aria-labelledby="titulo-como-funciona">
          <div className="inicio__como-texto">
            <h2 id="titulo-como-funciona">Como funciona</h2>
            <p className="inicio__como-sub">Mande do seu jeito: a mensagem do grupo ou um texto na hora vira um anúncio arrumado.</p>
            <PassosComoFunciona />
          </div>
          <div className="inicio__como-palco">
            <GrupoAoVivo />
          </div>
        </section>

        <section id="para-o-comercio" className="inicio__bloco inicio__bairro" aria-labelledby="titulo-para-quem">
          <div className="inicio__bairro-topo">
            <h2 id="titulo-para-quem">Bom para o bairro inteiro</h2>
            <p>Quem procura, quem anuncia e o comércio da esquina, no mesmo lugar.</p>
          </div>

          {/* Três cartões com foto: a foto é enfeite (alt vazio), o título diz para quem é. */}
          <ul className="inicio__para-quem">
            {PARA_QUEM.map((item) => (
              <li key={item.titulo} className="inicio__publico">
                <div className="inicio__publico-foto">
                  <img src={item.foto} alt="" loading="lazy" width="400" height="240" />
                  <span className="inicio__publico-icone" aria-hidden="true">
                    <img src={item.icone} alt="" width="34" height="34" />
                  </span>
                </div>
                <div className="inicio__publico-texto">
                  <h3>{item.titulo}</h3>
                  <p>{item.texto}</p>
                  <Link className="inicio__publico-link" to={item.link.para}>
                    {item.link.rotulo} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>

          <p className="inicio__seguranca">
            <span className="inicio__seguranca-icone">
              <IconeEscudoConferido />
            </span>
            Todo anúncio passa pela equipe do ISAC antes de aparecer, e qualquer pessoa pode denunciar o que parecer errado.
          </p>
        </section>

        <PerguntasFrequentes />

        <section className="inicio__final" aria-labelledby="titulo-final">
          <div className="inicio__final-texto">
            <h2 id="titulo-final">Seu anúncio pronto em menos de um minuto.</h2>
            <p>Cole a mensagem do grupo ou escreva do seu jeito. A IA monta o anúncio, o ISAC confere e os vizinhos te encontram.</p>
            <ul className="inicio__motivos">
              {MOTIVOS.map((motivo) => (
                <li key={motivo}>
                  <span aria-hidden="true">✓</span> {motivo}
                </li>
              ))}
            </ul>
          </div>
          <div className="inicio__acoes">
            <Link className="botao botao--destaque" to="/cadastro?voltar=%2Fpublicar">Criar conta grátis</Link>
            <Link className="botao botao--secundario inicio__botao-claro" to="/entrar">Já tenho conta · Entrar</Link>
          </div>

          {/* Enfeite do computador (some no celular): um anúncio "pronto", com o pin 3D em cima.
              É só ilustração, por isso fica escondido do leitor de tela. */}
          <div className="inicio__final-enfeite" aria-hidden="true">
            <img className="inicio__pronto-pino" src="/icones/pino-3d.png" alt="" width="54" height="90" />
            <div className="inicio__pronto">
              <img src="/fotos/fogao.jpg" alt="" width="300" height="150" loading="lazy" />
              <span className="inicio__pronto-selo">✓ Pronto em 40 s</span>
              <div className="inicio__pronto-corpo">
                <span className="inicio__pronto-cat">Produto</span>
                <strong>Fogão 4 bocas seminovo</strong>
                <span className="inicio__pronto-preco">R$ 250</span>
              </div>
            </div>
          </div>
        </section>

      </main>
    </CascaPagina>
  )
}
