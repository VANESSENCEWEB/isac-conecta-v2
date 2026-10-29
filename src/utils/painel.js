// =============================================================================
// PAINEL DE IMPACTO (regras puras, sem falar com o banco) · Etapa 11
// A barra da meta e os textos dos números. Os números vêm da função painel_de_impacto
// (migration 014), que só devolve contagens e somas: nenhum dado pessoal.
// =============================================================================

// Quanto da meta do mês já foi alcançado.
// Recebe a receita do mês e a meta (R$ 2.000).
// Devolve { porcento (0 a 100, para a barra), porcentoReal (pode passar de 100), falta }.
export function progressoDaMeta(receita, meta = 2000) {
  const valor = Math.max(0, Number(receita) || 0)
  const alvo = Math.max(1, Number(meta) || 2000)
  const porcentoReal = Math.round((valor / alvo) * 100)

  return {
    porcento: Math.min(100, porcentoReal),
    porcentoReal,
    falta: Math.max(0, alvo - valor),
  }
}

// Quantos comércios no plano Mensal ainda faltam para a meta (D22: R$ 30 por mês).
// Recebe quanto falta em reais e o preço do Mensal.
// Devolve o número de comércios (arredondado para cima).
export function comerciosParaAMeta(falta, precoMensal = 30) {
  return falta > 0 ? Math.ceil(falta / precoMensal) : 0
}

// A largura da barra de cada categoria, em relação à que tem mais anúncios.
// Recebe a lista [{ slug, nome, anuncios }].
// Devolve a mesma lista com "largura" (0 a 100).
export function barrasDasCategorias(categorias) {
  const maior = Math.max(1, ...categorias.map((categoria) => Number(categoria.anuncios) || 0))
  return categorias.map((categoria) => ({ ...categoria, largura: Math.round(((Number(categoria.anuncios) || 0) / maior) * 100) }))
}

// =============================================================================
// PAINEL DE GESTÃO · séries dos gráficos e avisos do sino (Etapa 1 do painel novo)
// As séries vêm da função painel_series (migration 016): só contagens por dia/mês.
// =============================================================================

// Soma um campo das linhas por dia.
// Recebe a lista por_dia e o nome do campo ("anuncios", "contas", "importados"...).
// Devolve o total (número).
export function somarCampo(porDia, campo) {
  return (porDia || []).reduce((total, linha) => total + (Number(linha?.[campo]) || 0), 0)
}

// Compara os últimos N dias com os N dias anteriores (para a setinha ↑ ↓ dos cartões).
// Recebe a lista por_dia (do mais antigo para hoje), o campo e N (padrão 7).
// Devolve { atual, anterior, porcento } — porcento é null quando não dá para comparar
// (período anterior zerado), para não mostrar "+∞%".
export function variacao(porDia, campo, dias = 7) {
  const lista = porDia || []
  const atual = somarCampo(lista.slice(-dias), campo)
  const anterior = somarCampo(lista.slice(-dias * 2, -dias), campo)
  const porcento = anterior > 0 ? Math.round(((atual - anterior) / anterior) * 100) : null
  return { atual, anterior, porcento }
}

// Rótulo curto de um dia para o eixo do gráfico: "28/10".
// Recebe a data "AAAA-MM-DD".
// Devolve o texto.
export function rotuloDoDia(dia) {
  const [, mes, data] = String(dia || '').split('-')
  return data && mes ? `${data}/${mes}` : ''
}

// Rótulo curto de um mês: "out".
// Recebe a data "AAAA-MM-DD" (primeiro dia do mês).
// Devolve o texto (3 letras, sem ponto).
export function rotuloDoMes(mes) {
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const numero = Number(String(mes || '').split('-')[1])
  return nomes[numero - 1] || ''
}

// Monta os avisos do sino do painel. Cada aviso diz o que fazer e leva para a tela certa.
// Recebe o painel (painel_de_impacto) e as séries (painel_series).
// Devolve a lista [{ id, nivel: 'alerta' | 'atencao' | 'info', texto, para }], os mais graves primeiro.
export function avisosDoPainel(painel, series) {
  const avisos = []

  if (!painel) {
    return avisos
  }

  const horas = series?.fila_mais_antiga_horas
  if (Number(painel.na_fila) > 0) {
    const velho = Number.isFinite(horas) && horas >= 24
    avisos.push({
      id: 'fila',
      nivel: velho ? 'alerta' : 'atencao',
      texto: velho
        ? `${painel.na_fila} anúncio(s) na fila. O mais antigo espera há ${Math.floor(horas / 24)} dia(s).`
        : `${painel.na_fila} anúncio(s) esperando aprovação.`,
      para: '/equipe/fila',
    })
  }

  if (Number(painel.anuncios_denunciados) > 0) {
    avisos.push({
      id: 'denuncias',
      nivel: 'alerta',
      texto: `${painel.anuncios_denunciados} anúncio(s) denunciado(s) para analisar.`,
      para: '/equipe/denuncias',
    })
  }

  // Dias seguidos sem importar a conversa do grupo, contando de hoje para trás.
  const porDia = series?.por_dia || []
  let semImportar = 0
  for (let i = porDia.length - 1; i >= 0 && !(Number(porDia[i].importados) > 0); i--) {
    semImportar++
  }
  if (porDia.length && semImportar >= 1) {
    avisos.push({
      id: 'importacao',
      nivel: semImportar >= 3 ? 'alerta' : 'atencao',
      texto: semImportar === 1
        ? 'A conversa do grupo ainda não foi importada hoje.'
        : `${semImportar} dias sem importar a conversa do grupo.`,
      para: '/equipe/convites/importar',
    })
  }

  if (Number(painel.pedem_ajuste) > 0) {
    avisos.push({
      id: 'ajuste',
      nivel: 'info',
      texto: `${painel.pedem_ajuste} anúncio(s) esperando o dono ajustar.`,
      para: '/equipe/fila',
    })
  }

  const peso = { alerta: 0, atencao: 1, info: 2 }
  return avisos.sort((a, b) => peso[a.nivel] - peso[b.nivel])
}
