// =============================================================================
// CATEGORIAS LIGADAS (regra pura, sem falar com o banco)
// A equipe pode desligar uma categoria (Etapa 9c). As telas usam esta função para
// mostrar só as ligadas, sem perder a categoria que um anúncio já tem.
// =============================================================================

// Filtra uma lista de categorias do app ({ id: slug, ... }) pelas que estão ligadas.
// Recebe a lista, os slugs ligados (ou null quando não deu para ler o banco)
// e uma categoria para manter mesmo desligada (a que o anúncio já usa).
// Devolve a lista filtrada, na ordem da equipe; "todos" sempre fica em primeiro.
export function filtrarLigadas(lista, slugsLigados, manter = '') {
  if (!Array.isArray(slugsLigados)) {
    return lista
  }

  const posicao = (id) => {
    const lugar = slugsLigados.indexOf(id)
    return id === 'todos' ? -1 : lugar === -1 ? slugsLigados.length : lugar
  }

  return lista
    .filter((item) => item.id === 'todos' || item.id === manter || slugsLigados.includes(item.id))
    .sort((a, b) => posicao(a.id) - posicao(b.id))
}

// Diz se a categoria pode ser escolhida num anúncio novo.
// Recebe o slug e os slugs ligados (ou null).
// Devolve true ou false. Sem a lista do banco, deixa escolher (o banco confere de novo).
export function categoriaLigada(slug, slugsLigados) {
  return !Array.isArray(slugsLigados) || slugsLigados.includes(slug)
}
