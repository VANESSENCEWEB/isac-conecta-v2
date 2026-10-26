// =============================================================================
// DENÚNCIAS (regras puras, sem falar com o banco) · Etapa 9b
// A lista de motivos é a mesma que o banco aceita (migration 010).
// =============================================================================

export const LIMITE_DETALHE = 500

// Os motivos que a pessoa escolhe ao denunciar.
export const MOTIVOS_DE_DENUNCIA = [
  'Golpe ou fraude',
  'Item proibido',
  'Informação falsa ou enganosa',
  'Anúncio repetido',
  'Conteúdo ofensivo',
  'Usa dados de outra pessoa',
  'Outro motivo',
]

// Confere a denúncia antes de mandar.
// Recebe { motivo, detalhe }.
// Devolve a frase do problema, ou vazio quando dá para enviar.
export function erroDaDenuncia({ motivo = '', detalhe = '' }) {
  if (!MOTIVOS_DE_DENUNCIA.includes(motivo)) {
    return 'Escolha o motivo.'
  }

  if (motivo === 'Outro motivo' && !detalhe.trim()) {
    return 'Conte em poucas palavras o que está errado.'
  }

  if (detalhe.length > LIMITE_DETALHE) {
    return `O detalhe pode ter até ${LIMITE_DETALHE} caracteres.`
  }

  return ''
}

// Junta as denúncias abertas por anúncio, para a tela da equipe.
// Recebe a lista de denúncias ({ anuncio_id, perfil_id, motivo, detalhe, criado_em, anuncios }).
// Devolve [{ anuncio, total, contas, visitantes, motivos: [{ motivo, vezes }], detalhes, ultima }],
// do anúncio com mais denúncias para o com menos.
export function agruparDenuncias(denuncias) {
  const porAnuncio = new Map()

  for (const denuncia of denuncias) {
    const grupo = porAnuncio.get(denuncia.anuncio_id) || {
      anuncioId: denuncia.anuncio_id,
      linhaDoAnuncio: denuncia.anuncios,
      total: 0,
      contas: new Set(),
      visitantes: 0,
      motivos: new Map(),
      detalhes: [],
      ultima: denuncia.criado_em,
    }

    grupo.total += 1

    if (denuncia.perfil_id) {
      grupo.contas.add(denuncia.perfil_id)
    } else {
      grupo.visitantes += 1
    }

    grupo.motivos.set(denuncia.motivo, (grupo.motivos.get(denuncia.motivo) || 0) + 1)

    if (denuncia.detalhe) {
      grupo.detalhes.push(denuncia.detalhe)
    }

    if (String(denuncia.criado_em) > String(grupo.ultima)) {
      grupo.ultima = denuncia.criado_em
    }

    porAnuncio.set(denuncia.anuncio_id, grupo)
  }

  return [...porAnuncio.values()]
    .map((grupo) => ({
      ...grupo,
      contas: grupo.contas.size,
      motivos: [...grupo.motivos.entries()]
        .map(([motivo, vezes]) => ({ motivo, vezes }))
        .sort((a, b) => b.vezes - a.vezes),
    }))
    .sort((a, b) => b.total - a.total || String(b.ultima).localeCompare(String(a.ultima)))
}
