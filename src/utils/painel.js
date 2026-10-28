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
