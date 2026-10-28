import { useNavigate } from 'react-router-dom'
import Botao from '../components/Botao.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { IconeCoracao, IconeMais } from '../components/Icones.jsx'
import './EntreParaPublicar.css'

// Prancheta do benefício "acompanhar", no mesmo traço dos outros ícones.
// Não recebe argumentos.
// Devolve o desenho, sem texto para o leitor de tela.
function IconePrancheta() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="4.5" y="3.5" width="11" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 3.2h4.2v2.2H8V3.2Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M7.5 9.2h5M7.5 12.2h3.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

const BENEFICIOS = [
  { texto: 'Publique produtos e serviços', classe: 'coral', Icone: IconeMais },
  { texto: 'Acompanhe seus anúncios', classe: 'teal', Icone: IconePrancheta },
  { texto: 'Salve o que gostar no bairro', classe: 'roxo', Icone: IconeCoracao },
]

// Convite para quem tenta publicar, favoritar ou abrir uma área sem estar logado.
// Não recebe propriedades.
// Devolve a ilustração, os benefícios e os três caminhos.
export default function EntreParaPublicar() {
  const navigate = useNavigate()

  return (
    <CascaPagina>
      <main className="entrar-publicar">
        <section className="entrar-publicar__hero">
          <span className="entrar-publicar__circulo entrar-publicar__circulo--coral" aria-hidden="true" />
          <span className="entrar-publicar__circulo entrar-publicar__circulo--amarelo" aria-hidden="true" />
          <p className="entrar-publicar__selo">Grátis para o bairro</p>
          <p className="entrar-publicar__chamada">Anuncie para a vizinhança inteira</p>
          <span className="entrar-publicar__atalho" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path
                d="M7 17 17 7M9 7h8v8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </section>

        <h1>
          Entre para <span>publicar</span>
        </h1>
        <p className="entrar-publicar__texto">
          Com sua conta você anuncia de graça e acompanha tudo num lugar só.
        </p>

        <ul className="entrar-publicar__beneficios">
          {BENEFICIOS.map((item) => {
            const Icone = item.Icone

            return (
              <li key={item.texto}>
                <span className={`entrar-publicar__icone entrar-publicar__icone--${item.classe}`}>
                  <Icone />
                </span>
                {item.texto}
              </li>
            )
          })}
        </ul>

        <div className="entrar-publicar__acoes">
          <Botao tipo="primario" icone className="botao--largo" onClick={() => navigate('/entrar')}>
            Entrar
          </Botao>
          <Botao tipo="secundario" className="botao--largo" onClick={() => navigate('/cadastro')}>
            Criar conta grátis
          </Botao>
          <Botao tipo="link" icone onClick={() => navigate('/vitrine')}>
            Só quero ver a vitrine
          </Botao>
        </div>
      </main>
    </CascaPagina>
  )
}
