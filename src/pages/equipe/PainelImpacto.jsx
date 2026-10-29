import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import {
  IconeBandeira,
  IconeCamadas,
  IconeEstrela,
  IconeFila,
  IconeGrade,
  IconeLista,
  IconePainel,
  IconePessoas,
  IconeTendencia,
} from '../../components/Icones.jsx'
import NumeroAnimado from '../../components/painel/NumeroAnimado.jsx'
import { buscarPainel, buscarSeries } from '../../services/painel.js'
import { emReais } from '../../utils/comercio.js'
import { avisosDoPainel, comerciosParaAMeta, progressoDaMeta, somarCampo, variacao } from '../../utils/painel.js'
import { Faisca, GraficoAnunciosPorDia, GraficoCategorias, GraficoFunil, GraficoOrigem, GraficoReceita } from './painel/Graficos.jsx'
import { CORES } from './painel/cores.js'
import SinoAvisos from './painel/SinoAvisos.jsx'
import './Equipe.css'
import './painel/Painel.css'

// =============================================================================
// PAINEL DE GESTÃO DA EQUIPE (/equipe/painel)
// Visão geral do ISAC Conecta: números do período, gráficos e avisos do dia.
// Só números somados: nenhum nome ou telefone aparece aqui (LGPD).
// Os dados vêm de duas funções do banco, que só a equipe consegue chamar:
//   • painel_de_impacto (migration 014): a foto de agora;
//   • painel_series (migration 016): os números dia a dia e mês a mês.
// =============================================================================

// Opções de período do seletor (em dias).
const PERIODOS = [7, 30, 90]

// Atalhos do menu lateral da equipe.
const ATALHOS = [
  { para: '/equipe/painel', rotulo: 'Visão geral', Icone: IconePainel },
  { para: '/equipe/fila', rotulo: 'Fila de anúncios', Icone: IconeFila },
  { para: '/equipe/denuncias', rotulo: 'Denúncias', Icone: IconeBandeira },
  { para: '/equipe/convites', rotulo: 'Convites do grupo', Icone: IconeLista },
  { para: '/equipe/usuarios', rotulo: 'Pessoas', Icone: IconePessoas },
  { para: '/equipe/selos', rotulo: 'Selos e destaques', Icone: IconeEstrela },
  { para: '/equipe/categorias', rotulo: 'Categorias', Icone: IconeGrade },
]

// Menu lateral da equipe (no celular vira uma faixa de atalhos que rola para o lado).
// Não recebe propriedades.
// Devolve a navegação.
function LateralEquipe() {
  return (
    <nav className="gestao__lateral" aria-label="Áreas da equipe">
      <p className="gestao__marca">Equipe ISAC</p>
      <ul>
        {ATALHOS.map(({ para, rotulo, Icone }) => (
          <li key={para}>
            <NavLink to={para} end className={({ isActive }) => (isActive ? 'gestao__atalho gestao__atalho--ativo' : 'gestao__atalho')}>
              <Icone />
              {rotulo}
            </NavLink>
          </li>
        ))}
      </ul>
      <Link className="gestao__importar" to="/equipe/convites/importar">
        <IconeCamadas />
        Importar conversa do grupo
      </Link>
    </nav>
  )
}

// Cartão de número com a setinha de tendência e o mini gráfico.
// Recebe o título, o valor, a variação ({ porcento }), a legenda, as linhas por dia,
// o campo do mini gráfico, a cor e como formatar o valor.
// Devolve o cartão.
function CartaoNumero({ titulo, valor, mudanca, legenda, porDia, campo, cor, formatar }) {
  const porcento = mudanca?.porcento
  const sentido = porcento === null || porcento === undefined ? 'igual' : porcento > 0 ? 'sobe' : porcento < 0 ? 'desce' : 'igual'

  return (
    <article className="cartao-numero">
      <p className="cartao-numero__titulo">{titulo}</p>
      <p className="cartao-numero__valor">
        <NumeroAnimado valor={valor} formatar={formatar} />
      </p>
      <p className="cartao-numero__legenda">
        {sentido !== 'igual' ? (
          <span className={`tendencia tendencia--${sentido}`}>
            <IconeTendencia />
            {porcento > 0 ? '+' : ''}{porcento}%
          </span>
        ) : null}
        {legenda}
      </p>
      {porDia && campo ? <Faisca porDia={porDia} campo={campo} cor={cor} /> : null}
    </article>
  )
}

// Um cartão de gráfico com título e uma frase explicando o que ele mostra.
// Recebe o título, a frase, a classe extra (largura na grade) e o gráfico (children).
// Devolve o cartão.
function CartaoGrafico({ titulo, explica, classe = '', children }) {
  return (
    <section className={`cartao-grafico ${classe}`}>
      <h2>{titulo}</h2>
      {explica ? <p className="cartao-grafico__explica">{explica}</p> : null}
      {children}
    </section>
  )
}

// Painel de gestão da equipe.
// Não recebe propriedades.
// Devolve a página.
export default function PainelImpacto() {
  const [periodo, setPeriodo] = useState(30)
  const [tentativa, setTentativa] = useState(0)
  const [carga, setCarga] = useState({ pronta: false, painel: null, series: null, erro: '' })

  // Busca a foto de agora e as séries ao abrir, ao trocar o período e ao tocar em "Atualizar".
  // Pede o DOBRO de dias para poder comparar com o período anterior (máximo 120 no banco).
  useEffect(() => {
    let viva = true

    Promise.all([buscarPainel(), buscarSeries(Math.min(periodo * 2, 120))]).then(([foto, linhas]) => {
      if (viva) {
        setCarga({ pronta: true, painel: foto.painel, series: linhas.series, erro: foto.erro || linhas.erro })
      }
    })

    return () => {
      viva = false
    }
  }, [periodo, tentativa])

  // Busca tudo de novo.
  // Não recebe argumentos.
  // Não devolve valor.
  function atualizar() {
    setCarga((atual) => ({ ...atual, pronta: false }))
    setTentativa((atual) => atual + 1)
  }

  const { painel, series } = carga

  // Só os dias do período escolhido (as séries vêm com o dobro, para comparar).
  const porDia = useMemo(() => (series?.por_dia || []).slice(-periodo), [series, periodo])
  const todosOsDias = series?.por_dia || []
  const avisos = useMemo(() => avisosDoPainel(painel, series), [painel, series])
  const meta = Number(painel?.meta_mensal) || 2000
  const receita = Number(painel?.receita_do_mes) || 0
  const progresso = progressoDaMeta(receita, meta)
  const ordenadas = [...(painel?.categorias || [])].filter((categoria) => categoria.anuncios > 0)

  return (
    <CascaPagina>
      <div className="gestao">
        <LateralEquipe />

        <main className="gestao__miolo">
          <header className="gestao__topo">
            <div>
              <p className="equipe__olho">EQUIPE ISAC · PAINEL DE GESTÃO</p>
              <h1>Visão geral</h1>
              <p className="gestao__subtitulo">Só números somados: nenhum nome ou telefone aparece aqui.</p>
            </div>

            <div className="gestao__controles">
              <div className="gestao__periodos" role="group" aria-label="Período">
                {PERIODOS.map((dias) => (
                  <button
                    key={dias}
                    type="button"
                    className={dias === periodo ? 'gestao__periodo gestao__periodo--ativo' : 'gestao__periodo'}
                    aria-pressed={dias === periodo}
                    onClick={() => setPeriodo(dias)}
                  >
                    {dias} dias
                  </button>
                ))}
              </div>
              <button type="button" className="gestao__atualizar" onClick={atualizar} disabled={!carga.pronta}>
                {carga.pronta ? 'Atualizar' : 'Atualizando…'}
              </button>
              <SinoAvisos avisos={avisos} />
            </div>
          </header>

          {carga.erro ? <Alerta tipo="erro" titulo="Não foi possível carregar o painel">{carga.erro}</Alerta> : null}

          {/* Esqueleto enquanto carrega pela primeira vez (cartões cinza piscando de leve). */}
          {!painel && !carga.erro ? (
            <div className="gestao__numeros" aria-busy="true" aria-label="Carregando os números">
              {[1, 2, 3, 4].map((n) => <div key={n} className="cartao-numero cartao-numero--esqueleto" />)}
            </div>
          ) : null}

          {painel ? (
            <>
              {/* Faixa de avisos importantes, visível sem abrir o sino. */}
              {avisos.some((aviso) => aviso.nivel === 'alerta') ? (
                <div className="gestao__faixa-alerta" role="status">
                  <strong>Atenção:</strong> {avisos.find((aviso) => aviso.nivel === 'alerta').texto}{' '}
                  <Link to={avisos.find((aviso) => aviso.nivel === 'alerta').para}>Resolver agora</Link>
                </div>
              ) : null}

              <div className="gestao__numeros">
                <CartaoNumero
                  titulo={`Anúncios novos · ${periodo} dias`}
                  valor={somarCampo(porDia, 'anuncios')}
                  mudanca={variacao(todosOsDias, 'anuncios', periodo)}
                  legenda="em relação ao período anterior"
                  porDia={porDia}
                  campo="anuncios"
                  cor={CORES.terracota}
                />
                <CartaoNumero
                  titulo={`Contas novas · ${periodo} dias`}
                  valor={somarCampo(porDia, 'contas')}
                  mudanca={variacao(todosOsDias, 'contas', periodo)}
                  legenda="em relação ao período anterior"
                  porDia={porDia}
                  campo="contas"
                  cor={CORES.verde}
                />
                <CartaoNumero
                  titulo={`Importados do grupo · ${periodo} dias`}
                  valor={somarCampo(porDia, 'importados')}
                  mudanca={variacao(todosOsDias, 'importados', periodo)}
                  legenda="anúncios trazidos da conversa"
                  porDia={porDia}
                  campo="importados"
                  cor={CORES.azul}
                />
                <article className="cartao-numero cartao-numero--meta">
                  <p className="cartao-numero__titulo">Receita do mês (destaques)</p>
                  <p className="cartao-numero__valor">
                    <NumeroAnimado valor={receita} formatar={emReais} />
                  </p>
                  <div
                    className="meta-anel"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progresso.porcento}
                    aria-label={`${progresso.porcentoReal}% da meta de ${emReais(meta)}`}
                  >
                    <span style={{ width: `${progresso.porcento}%` }} />
                  </div>
                  <p className="cartao-numero__legenda">
                    {progresso.falta > 0
                      ? `${progresso.porcentoReal}% da meta · faltam ${comerciosParaAMeta(progresso.falta)} comércio(s) no Mensal`
                      : `Meta batida: ${progresso.porcentoReal}%`}
                  </p>
                </article>
              </div>

              <div className="gestao__graficos">
                <CartaoGrafico
                  classe="cartao-grafico--largo"
                  titulo="Anúncios por dia"
                  explica="Quantos anúncios entraram em cada dia e quantos deles estão na vitrine hoje."
                >
                  <GraficoAnunciosPorDia porDia={porDia} />
                </CartaoGrafico>

                <CartaoGrafico titulo="Agora na moderação" explica="Toque para abrir a lista.">
                  <ul className="agora">
                    <li><Link to="/equipe/fila"><span>Na fila</span><strong>{painel.na_fila}</strong></Link></li>
                    <li><Link to="/equipe/fila"><span>Pedem ajuste</span><strong>{painel.pedem_ajuste}</strong></Link></li>
                    <li><Link to="/equipe/denuncias"><span>Denunciados</span><strong>{painel.anuncios_denunciados}</strong></Link></li>
                    <li><Link to="/equipe/selos"><span>Destaques ativos</span><strong>{painel.destaques_ativos}</strong></Link></li>
                    <li><Link to="/equipe/usuarios"><span>Comércios verificados</span><strong>{painel.comercios_verificados}</strong></Link></li>
                    <li><Link to="/equipe/usuarios"><span>Contas no app</span><strong>{painel.contas_total}</strong></Link></li>
                  </ul>
                </CartaoGrafico>

                <CartaoGrafico
                  titulo="Funil dos convites"
                  explica="Dos anúncios importados do grupo, quantos receberam convite e quantos viraram anúncio no app."
                >
                  <GraficoFunil funil={series?.funil_convites} />
                </CartaoGrafico>

                <CartaoGrafico
                  classe="cartao-grafico--duplo"
                  titulo="Receita x meta"
                  explica={`Destaques aprovados nos últimos 6 meses. A linha tracejada é a meta de ${emReais(meta)}.`}
                >
                  <GraficoReceita meses={series?.receita_por_mes || []} meta={meta} />
                </CartaoGrafico>

                <CartaoGrafico classe="cartao-grafico--duplo" titulo="Categorias no ar" explica="Anúncios na vitrine agora, por categoria.">
                  {ordenadas.length ? (
                    <GraficoCategorias categorias={ordenadas} />
                  ) : (
                    <p className="cartao-grafico__vazio">Nenhum anúncio no ar ainda.</p>
                  )}
                </CartaoGrafico>
                <CartaoGrafico titulo="De onde vêm os anúncios" explica={`Nos últimos ${periodo > 60 ? 120 : periodo * 2} dias.`}>
                  <GraficoOrigem origem={series?.origem} />
                </CartaoGrafico>

              </div>

              <p className="equipe__nota">
                Atualizado às {new Date(painel.atualizado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.
                Pagamento dos destaques simulado nesta versão (ambiente de teste).
              </p>
            </>
          ) : null}
        </main>
      </div>
    </CascaPagina>
  )
}
