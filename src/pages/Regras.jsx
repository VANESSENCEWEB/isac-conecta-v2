import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CascaPagina from '../components/CascaPagina.jsx'
import { ABAS_LEGAIS, DOCUMENTOS_LEGAIS } from '../dados/textosLegais.js'
import { useSecaoVisivel } from '../hooks/useSecaoVisivel.js'
import BlocoLegal from './regras/BlocoLegal.jsx'
import LateralRegras from './regras/LateralRegras.jsx'
import './Regras.css'

// Abas do topo: Termos de uso, Política de privacidade e Termo de Destaque.
// Cada aba é um link para a sua rota; a aba atual fica verde.
// Recebe a aba atual. Devolve a fileira de abas.
function AbasLegais({ atual }) {
  return (
    <nav className="regras__abas" aria-label="Textos legais">
      {ABAS_LEGAIS.map((aba) => (
        <Link
          key={aba.id}
          to={aba.para}
          aria-current={atual === aba.id ? 'page' : undefined}
          className={atual === aba.id ? 'regras__aba regras__aba--ativa' : 'regras__aba'}
        >
          {aba.rotulo}
        </Link>
      ))}
    </nav>
  )
}

// Uma seção do documento: título com âncora (#id) e os blocos de texto.
// Recebe a seção. Devolve a <section>.
function SecaoLegal({ secao }) {
  return (
    <section id={secao.id} className="regras__secao" aria-labelledby={`${secao.id}-titulo`}>
      <h3 id={`${secao.id}-titulo`}>{secao.titulo}</h3>
      {secao.blocos.map((bloco, posicao) => (
        <BlocoLegal key={`${secao.id}-${posicao}`} bloco={bloco} />
      ))}
    </section>
  )
}

// Se a pessoa abriu a página já com uma âncora (ex.: /termos#proibido),
// rola até a seção depois que o texto aparece na tela.
// Recebe o hash do endereço (ex.: "#proibido"). Não devolve valor.
function useRolarParaAncora(hash) {
  useEffect(() => {
    if (!hash) {
      return
    }

    const id = decodeURIComponent(hash.slice(1))
    const alvo = document.getElementById(id)
    alvo?.scrollIntoView({ block: 'start' })
  }, [hash])
}

// Página "Regras do ISAC Conecta", igual ao Figma desktop de 07/nov
// (e organizada em uma coluna no celular).
// Recebe a aba: "termos", "privacidade" ou "destaque" (vem da rota em App.jsx).
// Devolve a página com as abas, o índice, o documento e o rodapé.
export default function Regras({ aba }) {
  const atual = DOCUMENTOS_LEGAIS[aba] ? aba : 'termos'
  const documento = DOCUMENTOS_LEGAIS[atual]
  const ativa = useSecaoVisivel(documento.secoes.map((secao) => secao.id))
  const { hash } = useLocation()

  useRolarParaAncora(hash)

  return (
    <CascaPagina>
      <main className="regras">
        <header className="regras__topo">
          <nav className="regras__caminho" aria-label="Você está em">
            <Link to="/">Início</Link>
            <span aria-hidden="true">›</span>
            <span>Regras do ISAC Conecta</span>
          </nav>
          <p className="regras__olho">Termos e privacidade</p>
          <h1>Regras do ISAC Conecta</h1>
          <p className="regras__subtitulo">
            As regras que valem para todo mundo que usa a vitrine do bairro. Escritas em linguagem simples, para você
            saber o que pode, o que não pode e como cuidamos dos seus dados.
          </p>
          <AbasLegais atual={atual} />
        </header>

        <div className="regras__corpo">
          <LateralRegras secoes={documento.secoes} ativa={ativa} />

          <article className="regras__documento" aria-labelledby="regras-documento-titulo">
            <div className="regras__documento-topo">
              <h2 id="regras-documento-titulo">{documento.titulo}</h2>
              <p className="regras__versao">{documento.versao}</p>
              <p className="regras__abertura">{documento.abertura}</p>
            </div>

            {documento.secoes.map((secao) => (
              <SecaoLegal key={secao.id} secao={secao} />
            ))}
          </article>
        </div>
      </main>
    </CascaPagina>
  )
}
