import { useLocation, useNavigate } from 'react-router-dom'
import Botao from '../components/Botao.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { IconeCoracao, IconeMais } from '../components/Icones.jsx'
import { linkComVolta } from '../utils/destinoSeguro.js'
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

const BENEFICIO_PUBLICAR = { texto: 'Publique produtos e serviços', classe: 'coral', Icone: IconeMais }
const BENEFICIO_ACOMPANHAR = { texto: 'Acompanhe seus anúncios', classe: 'teal', Icone: IconePrancheta }
const BENEFICIO_SALVAR = { texto: 'Salve o que gostar no bairro', classe: 'roxo', Icone: IconeCoracao }

// Os textos de cada motivo. A tela é a mesma; muda só o convite.
//   • "publicar": quem tocou em Anunciar (ou abriu outra área de quem anuncia);
//   • "salvos": quem tocou em Salvos, na barra de baixo, sem ter entrado.
// O benefício que combina com o motivo vem primeiro na lista.
const TEXTOS = {
  publicar: {
    chamada: 'Anuncie para a vizinhança inteira',
    tituloInicio: 'Entre para',
    tituloDestaque: 'publicar',
    texto: 'Com sua conta você anuncia de graça e acompanha tudo num lugar só.',
    beneficios: [BENEFICIO_PUBLICAR, BENEFICIO_ACOMPANHAR, BENEFICIO_SALVAR],
  },
  salvos: {
    chamada: 'Guarde o que gostou no bairro',
    tituloInicio: 'Entre para ver seus',
    tituloDestaque: 'salvos',
    texto: 'Com sua conta você salva anúncios do bairro e encontra tudo de novo quando quiser.',
    beneficios: [BENEFICIO_SALVAR, BENEFICIO_PUBLICAR, BENEFICIO_ACOMPANHAR],
  },
}

// Convite para quem tenta publicar, ver os salvos ou abrir uma área sem estar logado.
// No celular: cartão verde em cima e o texto embaixo. No computador: os dois lado a lado.
// Recebe motivo: "publicar" (padrão) ou "salvos".
// Devolve a ilustração, os benefícios e os três caminhos.
// Entrar e Criar conta guardam a página atual: depois do login, a pessoa volta para ela.
export default function EntreParaPublicar({ motivo = 'publicar' }) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const textos = TEXTOS[motivo] || TEXTOS.publicar
  // Página atual (ex.: "/perfil?aba=salvos"), para voltar a ela depois de entrar.
  const paginaAtual = `${pathname}${search}`

  return (
    <CascaPagina>
      <main className="entrar-publicar">
        <section className="entrar-publicar__hero">
          <span className="entrar-publicar__circulo entrar-publicar__circulo--coral" aria-hidden="true" />
          <span className="entrar-publicar__circulo entrar-publicar__circulo--amarelo" aria-hidden="true" />
          <p className="entrar-publicar__selo">Grátis para o bairro</p>
          <p className="entrar-publicar__chamada">{textos.chamada}</p>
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

        {/* Coluna do texto. No celular fica embaixo do cartão verde;
            no computador fica ao lado dele (veja EntreParaPublicar.css). */}
        <div className="entrar-publicar__conteudo">
        <h1>
          {textos.tituloInicio} <span>{textos.tituloDestaque}</span>
        </h1>
        <p className="entrar-publicar__texto">
          {textos.texto}
        </p>

        <ul className="entrar-publicar__beneficios">
          {textos.beneficios.map((item) => {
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
          <Botao tipo="primario" icone className="botao--largo" onClick={() => navigate(linkComVolta('/entrar', paginaAtual))}>
            Entrar
          </Botao>
          <Botao tipo="secundario" className="botao--largo" onClick={() => navigate(linkComVolta('/cadastro', paginaAtual))}>
            Criar conta grátis
          </Botao>
          <Botao tipo="link" icone onClick={() => navigate('/vitrine')}>
            Só quero ver a vitrine
          </Botao>
        </div>
        </div>
      </main>
    </CascaPagina>
  )
}
