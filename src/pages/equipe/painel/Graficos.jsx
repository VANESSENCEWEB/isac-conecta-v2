import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { emReais } from '../../../utils/comercio.js'
import { rotuloDoDia, rotuloDoMes } from '../../../utils/painel.js'
import { prefereMenosMovimento } from '../../../utils/topoDoInicio.js'
import { CORES } from './cores.js'

// =============================================================================
// GRÁFICOS DO PAINEL DE GESTÃO (biblioteca Recharts)
// O Recharts desenha em SVG e precisa da cor de verdade (não lê variáveis do CSS),
// então as cores ficam em ./cores.js, como CÓPIAS dos tokens de src/styles/tokens.css.
// Todos os gráficos animam ao aparecer, menos para quem pediu menos movimento.
// =============================================================================


// Cor de cada categoria (mesmas da vitrine).
const COR_DA_CATEGORIA = {
  produtos: '#c93f27',
  servicos: '#146b6b',
  imoveis: '#8a6200',
  vagas: '#5a3fcc',
  eventos: '#b02a60',
  comunitario: '#1f7a45',
}

// Animação ligada? (desliga para quem prefere menos movimento)
const anima = () => !prefereMenosMovimento()

// Estilo comum dos eixos (letra pequena, cor suave).
const EIXO = { fontSize: 12, fill: CORES.texto }

// Texto da legenda sempre na cor de texto (o amarelo sozinho fica difícil de ler).
const textoDaLegenda = (valor) => <span style={{ color: CORES.texto }}>{valor}</span>

// Caixinha que aparece ao passar o mouse/dedo num ponto do gráfico.
// Recebe as props do Recharts (active, payload, label) e como formatar o rótulo e o valor.
// Devolve a caixa ou nada.
function Dica({ active, payload, label, rotulo = (valor) => valor, valor = (n) => n }) {
  if (!active || !payload?.length) {
    return null
  }

  return (
    <div className="grafico-dica">
      <p className="grafico-dica__titulo">{rotulo(label)}</p>
      {payload.map((item) => (
        <p key={item.dataKey}>
          <span className="grafico-dica__cor" style={{ background: item.color }} aria-hidden="true" />
          {item.name}: <strong>{valor(item.value)}</strong>
        </p>
      ))}
    </div>
  )
}

// Mini gráfico de linha para dentro dos cartões de número (sem eixos).
// Recebe as linhas por dia, o campo e a cor.
// Devolve o gráfico (decorativo: o número do cartão já diz tudo ao leitor de tela).
export function Faisca({ porDia, campo, cor = CORES.verde }) {
  const id = `faisca-${campo}`
  return (
    <div className="faisca" aria-hidden="true">
      <ResponsiveContainer width="100%" height={44}>
        <AreaChart data={porDia} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cor} stopOpacity={0.35} />
              <stop offset="100%" stopColor={cor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey={campo} stroke={cor} strokeWidth={2} fill={`url(#${id})`} isAnimationActive={anima()} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

// Anúncios por dia: quantos foram criados e quantos desses estão no ar.
// Recebe as linhas por dia.
export function GraficoAnunciosPorDia({ porDia }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={porDia} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
        <defs>
          <linearGradient id="g-anuncios" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CORES.terracota} stopOpacity={0.3} />
            <stop offset="100%" stopColor={CORES.terracota} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="g-no-ar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CORES.verde} stopOpacity={0.3} />
            <stop offset="100%" stopColor={CORES.verde} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CORES.grade} vertical={false} />
        <XAxis dataKey="dia" tickFormatter={rotuloDoDia} tick={EIXO} tickLine={false} axisLine={false} minTickGap={18} />
        <YAxis allowDecimals={false} tick={EIXO} tickLine={false} axisLine={false} />
        <Tooltip content={<Dica rotulo={rotuloDoDia} />} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} formatter={textoDaLegenda} />
        <Area name="Criados" type="monotone" dataKey="anuncios" stroke={CORES.terracota} strokeWidth={2.5} fill="url(#g-anuncios)" isAnimationActive={anima()} />
        <Area name="No ar hoje" type="monotone" dataKey="no_ar" stroke={CORES.verde} strokeWidth={2.5} fill="url(#g-no-ar)" isAnimationActive={anima()} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// Receita dos destaques mês a mês, com a linha da meta (R$ 2.000).
// Recebe a lista [{ mes, receita }] e a meta.
export function GraficoReceita({ meses, meta }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={meses} margin={{ top: 16, right: 12, bottom: 0, left: -6 }}>
        <CartesianGrid stroke={CORES.grade} vertical={false} />
        <XAxis dataKey="mes" tickFormatter={rotuloDoMes} tick={EIXO} tickLine={false} axisLine={false} />
        <YAxis tick={EIXO} tickLine={false} axisLine={false} tickFormatter={(n) => `R$ ${n}`} domain={[0, (max) => Math.max(max, meta) * 1.1]} />
        <Tooltip content={<Dica rotulo={rotuloDoMes} valor={emReais} />} cursor={{ fill: CORES.grade, opacity: 0.4 }} />
        <ReferenceLine y={meta} stroke={CORES.terracota} strokeDasharray="5 5" label={{ value: `Meta ${emReais(meta)}`, position: 'insideTopRight', fill: CORES.terracota, fontSize: 12 }} />
        <Bar name="Receita" dataKey="receita" fill={CORES.verde} radius={[8, 8, 0, 0]} isAnimationActive={anima()} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// Funil dos convites: importados do grupo → convidados → aceitos (viraram anúncio).
// Recebe { importados, convidados, aceitos }.
export function GraficoFunil({ funil }) {
  const etapas = [
    { etapa: 'Importados do grupo', total: Number(funil?.importados) || 0, cor: CORES.amarelo },
    { etapa: 'Convidados', total: Number(funil?.convidados) || 0, cor: CORES.terracota },
    { etapa: 'Aceitos', total: Number(funil?.aceitos) || 0, cor: CORES.verde },
  ]

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={etapas} layout="vertical" margin={{ top: 4, right: 36, bottom: 0, left: 8 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="etapa" width={140} tick={EIXO} tickLine={false} axisLine={false} />
        <Tooltip content={<Dica />} cursor={{ fill: CORES.grade, opacity: 0.4 }} />
        <Bar name="Total" dataKey="total" radius={[0, 10, 10, 0]} barSize={28} label={{ position: 'right', fill: CORES.texto, fontSize: 13, fontWeight: 700 }} isAnimationActive={anima()}>
          {etapas.map((item) => <Cell key={item.etapa} fill={item.cor} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// Rosca: anúncios colados x importados do grupo no período.
// Recebe { colado, importado }.
export function GraficoOrigem({ origem }) {
  const fatias = [
    { nome: 'Colados no app', total: Number(origem?.colado) || 0, cor: CORES.verde },
    { nome: 'Importados do grupo', total: Number(origem?.importado) || 0, cor: CORES.amarelo },
  ]

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Tooltip content={<Dica />} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} formatter={textoDaLegenda} />
        <Pie data={fatias} dataKey="total" nameKey="nome" innerRadius={52} outerRadius={80} paddingAngle={3} isAnimationActive={anima()}>
          {fatias.map((fatia) => <Cell key={fatia.nome} fill={fatia.cor} name={fatia.nome} />)}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  )
}

// Categorias com mais anúncios no ar, em barras deitadas, cada uma na sua cor.
// Recebe a lista [{ slug, nome, anuncios }].
export function GraficoCategorias({ categorias }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(180, categorias.length * 38)}>
      <BarChart data={categorias} layout="vertical" margin={{ top: 4, right: 30, bottom: 0, left: 8 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="nome" width={100} tick={EIXO} tickLine={false} axisLine={false} />
        <Tooltip content={<Dica />} cursor={{ fill: CORES.grade, opacity: 0.4 }} />
        <Bar name="No ar" dataKey="anuncios" radius={[0, 10, 10, 0]} barSize={20} label={{ position: 'right', fill: CORES.texto, fontSize: 12, fontWeight: 700 }} isAnimationActive={anima()}>
          {categorias.map((categoria) => <Cell key={categoria.slug} fill={COR_DA_CATEGORIA[categoria.slug] || CORES.verde} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
