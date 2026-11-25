// =============================================================================
// TEXTO DA VITRINE QUANDO NÃO APARECE NENHUM ANÚNCIO
// Dois casos diferentes:
//   • a pessoa digitou uma busca: o problema é a palavra, então sugerimos tirar filtros;
//   • não digitou nada: a categoria (ou o bairro) ainda está vazia, então convidamos
//     a pessoa a ser a primeira a publicar.
// Regra pura, sem banco nem tela, para poder testar.
// =============================================================================

// Monta o título, o texto e quais botões a vitrine vazia mostra.
// Recebe { busca, nomeCategoria, bairro }: o texto buscado, o nome da categoria
// ativa ('' ou 'Todos' quer dizer todas) e o bairro filtrado ('' quer dizer todos).
// Devolve { titulo, texto, convidaPublicar, mostraLimpar }.
export function textoDaListaVazia({ busca = '', nomeCategoria = '', bairro = '' } = {}) {
  const buscou = String(busca).trim() !== ''
  const temBairro = String(bairro).trim() !== ''

  if (buscou) {
    return {
      titulo: 'Nenhum anúncio encontrado',
      texto: 'Tente outra palavra ou tire alguns filtros para ver mais anúncios do bairro.',
      convidaPublicar: false,
      mostraLimpar: true,
    }
  }

  const categoria = String(nomeCategoria).trim()
  const lugar = [
    categoria && categoria !== 'Todos' ? `em ${categoria}` : '',
    temBairro ? `no bairro ${bairro.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  return {
    titulo: lugar ? `Ainda não tem anúncio ${lugar}` : 'Ainda não tem anúncio aqui',
    texto: 'Seja a primeira pessoa a publicar. É grátis, e a equipe do ISAC confere antes de aparecer.',
    convidaPublicar: true,
    // Com bairro escolhido, a pessoa pode querer ver os outros bairros antes de publicar.
    mostraLimpar: temBairro,
  }
}
