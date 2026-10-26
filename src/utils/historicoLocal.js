// =============================================================================
// HISTÓRICO SÓ NESTE APARELHO
// "Vistos recentemente" e "Você chamou no WhatsApp", na aba Histórico do Perfil.
// Fica guardado só no navegador da pessoa (localStorage): não vai para o banco,
// ninguém da equipe vê, e a pessoa pode limpar quando quiser (LGPD: o mínimo de dados).
// Guarda só id, título, bairro e a data. Nada de telefone.
// =============================================================================

const CHAVES = { vistos: 'isac:vistos', contatos: 'isac:contatos' }
const LIMITE = 20

// Lê uma lista do armazenamento do navegador, sem quebrar se ele estiver bloqueado.
// Recebe o tipo ("vistos" ou "contatos") e o armazenamento (dá para trocar nos testes).
// Devolve a lista, ou [] quando não há nada ou deu erro.
export function lerHistorico(tipo, armazenamento = globalThis.localStorage) {
  try {
    const lista = JSON.parse(armazenamento?.getItem(CHAVES[tipo]) || '[]')
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}

// Guarda um anúncio no topo da lista, sem repetir, com no máximo 20 itens.
// Recebe o tipo, o anúncio ({ id, titulo, bairro }), o armazenamento e "agora".
// Não devolve valor. Se o navegador bloquear o armazenamento, simplesmente não guarda.
export function registrarNoHistorico(tipo, anuncio, armazenamento = globalThis.localStorage, agora = new Date()) {
  if (!anuncio?.id || !CHAVES[tipo]) {
    return
  }

  const item = {
    id: String(anuncio.id),
    titulo: String(anuncio.titulo || '').slice(0, 80),
    bairro: String(anuncio.bairro || '').slice(0, 60),
    quando: agora.toISOString(),
  }
  const lista = [item, ...lerHistorico(tipo, armazenamento).filter((antigo) => antigo.id !== item.id)].slice(0, LIMITE)

  try {
    armazenamento?.setItem(CHAVES[tipo], JSON.stringify(lista))
  } catch {
    // Navegador em modo privado ou cheio: segue sem guardar.
  }
}

// Apaga o histórico deste aparelho.
// Recebe o armazenamento.
// Não devolve valor.
export function limparHistorico(armazenamento = globalThis.localStorage) {
  try {
    armazenamento?.removeItem(CHAVES.vistos)
    armazenamento?.removeItem(CHAVES.contatos)
  } catch {
    // Sem armazenamento: nada para limpar.
  }
}
