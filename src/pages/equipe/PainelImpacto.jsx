import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { buscarPainel } from '../../services/painel.js'
import { emReais } from '../../utils/comercio.js'
import { barrasDasCategorias, comerciosParaAMeta, progressoDaMeta } from '../../utils/painel.js'
import './Equipe.css'

// Nome do mês atual: "outubro".
// Não recebe argumentos.
// Devolve o texto.
function mesAtual() {
  return new Date().toLocaleDateString('pt-BR', { month: 'long' })
}

// Um número do painel. Vira link quando tem uma tela para agir sobre ele.
// Recebe o valor, o rótulo, o destino (opcional) e o tom (cor da faixa do semáforo).
// Devolve o cartão.
function Numero({ valor, rotulo, para, tom = 'neutro' }) {
  const conteudo = (
    <>
      <strong>{valor}</strong>
      <span>{rotulo}</span>
    </>
  )

  return para ? (
    <Link className={`painel-numero painel-numero--${tom}`} to={para}>{conteudo}</Link>
  ) : (
    <div className={`painel-numero painel-numero--${tom}`}>{conteudo}</div>
  )
}

// A barra da meta de R$ 2.000 por mês com destaques (D04, D22).
// Recebe a receita do mês e a meta.
// Devolve o cartão.
function BarraDaMeta({ receita, meta }) {
  const progresso = progressoDaMeta(receita, meta)
  const comercios = comerciosParaAMeta(progresso.falta)

  return (
    <section className="painel-meta" aria-labelledby="titulo-meta">
      <h2 id="titulo-meta">Receita com destaques em {mesAtual()}</h2>
      <p className="painel-meta__valores">
        <strong>{emReais(receita)}</strong>
        <span>de {emReais(meta)} por mês</span>
      </p>
      <div
        className="painel-meta__barra"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progresso.porcento}
        aria-label={`${progresso.porcentoReal}% da meta do mês`}
      >
        <span style={{ width: `${progresso.porcento}%` }} />
      </div>
      <p className="painel-meta__texto">
        {progresso.falta > 0
          ? `${progresso.porcentoReal}% da meta. Faltam ${emReais(progresso.falta)}, uns ${comercios} comércio(s) no plano Mensal.`
          : `Meta batida! ${progresso.porcentoReal}% da meta do mês.`}
      </p>
      <p className="equipe__nota">Pagamento simulado nesta versão (ambiente de teste). Conta só destaque aprovado pela equipe.</p>
    </section>
  )
}

// As categorias com mais anúncios no ar, em barras.
// Recebe a lista [{ slug, nome, anuncios }].
// Devolve a seção.
function Categorias({ categorias }) {
  const barras = barrasDasCategorias(categorias)

  return (
    <section className="painel-categorias" aria-labelledby="titulo-categorias-painel">
      <h2 id="titulo-categorias-painel" className="analise__rotulo">Categorias com mais anúncios no ar</h2>
      <ul>
        {barras.map((categoria) => (
          <li key={categoria.slug}>
            <span className="painel-categorias__nome">{categoria.nome}</span>
            <span className="painel-categorias__trilho" aria-hidden="true">
              <span className={`painel-categorias__barra painel-categorias__barra--${categoria.slug}`} style={{ width: `${categoria.largura}%` }} />
            </span>
            <strong>{categoria.anuncios}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}

// Painel de impacto da equipe (/equipe/painel, RF36): só números somados, sem dado pessoal.
// Não recebe propriedades.
// Devolve a página.
export default function PainelImpacto() {
  const [carga, setCarga] = useState({ pronta: false, painel: null, erro: '' })
  const [tentativa, setTentativa] = useState(0)

  // Busca os números ao abrir e ao tocar em "Atualizar".
  useEffect(() => {
    let viva = true

    buscarPainel().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [tentativa])

  // Busca os números de novo.
  // Não recebe argumentos.
  // Não devolve valor.
  function atualizar() {
    setCarga((atual) => ({ ...atual, pronta: false }))
    setTentativa((atual) => atual + 1)
  }

  const painel = carga.painel

  return (
    <CascaPagina>
      <main className="equipe painel">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · IMPACTO</p>
          <h1>Painel de impacto</h1>
          <p>Só números somados: nenhum nome ou telefone aparece aqui.</p>
          <Botao tipo="secundario" onClick={atualizar} desabilitado={!carga.pronta}>Atualizar</Botao>
        </header>

        {!carga.pronta ? <p aria-busy="true">Carregando os números…</p> : null}
        {carga.erro ? <Alerta tipo="erro" titulo="Não foi possível carregar o painel">{carga.erro}</Alerta> : null}

        {painel ? (
          <>
            <BarraDaMeta receita={Number(painel.receita_do_mes)} meta={Number(painel.meta_mensal)} />

            <section aria-labelledby="titulo-vitrine-painel">
              <h2 id="titulo-vitrine-painel" className="analise__rotulo">Vitrine e moderação</h2>
              <div className="painel-numeros">
                <Numero valor={painel.anuncios_no_ar} rotulo="Anúncios no ar" tom="ativo" />
                <Numero valor={painel.na_fila} rotulo="Na fila" tom="pendente" para="/equipe/fila" />
                <Numero valor={painel.pedem_ajuste} rotulo="Pedem ajuste" tom="ajuste" />
                <Numero valor={painel.anuncios_denunciados} rotulo="Denunciados" tom="recusado" para="/equipe/denuncias" />
                <Numero valor={painel.anuncios_no_mes} rotulo={`Publicados em ${mesAtual()}`} />
              </div>
            </section>

            <section aria-labelledby="titulo-pessoas-painel">
              <h2 id="titulo-pessoas-painel" className="analise__rotulo">Pessoas e comércio</h2>
              <div className="painel-numeros">
                <Numero valor={painel.contas_total} rotulo="Contas no app" para="/equipe/usuarios" />
                <Numero valor={painel.contas_novas_no_mes} rotulo={`Novas em ${mesAtual()}`} />
                <Numero valor={painel.comercios_verificados} rotulo="Comércios verificados" tom="ativo" />
                <Numero valor={painel.destaques_ativos} rotulo="Destaques ativos" para="/equipe/selos" />
                <Numero valor={painel.convites_mandados_no_mes} rotulo="Convites mandados no mês" para="/equipe/convites" />
                <Numero valor={painel.convites_aceitos_no_mes} rotulo="Convites aceitos no mês" tom="ativo" />
              </div>
            </section>

            <Categorias categorias={painel.categorias || []} />

            <p className="equipe__nota">
              Atualizado às {new Date(painel.atualizado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.
            </p>
          </>
        ) : null}
      </main>
    </CascaPagina>
  )
}
