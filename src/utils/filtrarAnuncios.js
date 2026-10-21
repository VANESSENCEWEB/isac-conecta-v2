import { precoParaOrdenar } from './formatarPreco.js'

// Diz se o anúncio passa pela busca, categoria, bairro e raio.
// Recebe o anúncio e os filtros (busca, categoria, bairro, raioKm).
// Devolve true ou false.
function anuncioPassaNoFiltro(anuncio, filtros) {
  const busca = filtros.busca.trim().toLowerCase()

  if (filtros.categoria && filtros.categoria !== 'todos' && anuncio.categoria !== filtros.categoria) {
    return false
  }

  if (filtros.bairro && anuncio.bairro !== filtros.bairro) {
    return false
  }

  if (filtros.raioKm != null && anuncio.distanciaKm > filtros.raioKm) {
    return false
  }

  if (!busca) {
    return true
  }

  const texto = `${anuncio.titulo} ${anuncio.descricao}`.toLowerCase()
  return texto.includes(busca)
}

// Filtra e ordena a lista de exemplo.
// Recebe a lista e os filtros. ordem pode ser "recentes", "perto" ou "preco".
// Devolve uma lista nova, sem mudar a original.
export function filtrarAnuncios(anuncios, filtros) {
  const encontrados = anuncios.filter((anuncio) => anuncioPassaNoFiltro(anuncio, filtros))

  return [...encontrados].sort((a, b) => {
    if (filtros.ordem === 'perto') {
      return a.distanciaKm - b.distanciaKm
    }

    if (filtros.ordem === 'preco') {
      return precoParaOrdenar(a) - precoParaOrdenar(b)
    }

    return a.horasAtras - b.horasAtras
  })
}
