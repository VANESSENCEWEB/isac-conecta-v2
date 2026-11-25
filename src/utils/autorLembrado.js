import { nomeComparavel } from './conversaWhatsApp.js'

// =============================================================================
// LEMBRAR "QUEM É VOCÊ" NA IMPORTAÇÃO DO .TXT
// Na conversa do WhatsApp, a pessoa aparece com o nome que ela usa lá (apelido, emoji...).
// Quando ela escolhe qual é o dela, guardamos esse nome SÓ neste aparelho (localStorage),
// numa chave com o id da conta (um código aleatório, sem dado pessoal). Na próxima importação,
// se o mesmo nome estiver no arquivo, o app já escolhe sozinho e a pessoa só confere.
// Nada disso vai para o banco. Quem trocar de conta no mesmo aparelho não herda a escolha.
// =============================================================================

const PREFIXO = 'isac:autor:'

// Monta a chave da conta, ou vazio se não houver id.
// Recebe o id da conta.
// Devolve o texto da chave.
function chaveDa(idDaConta) {
  return idDaConta ? `${PREFIXO}${idDaConta}` : ''
}

// Guarda o nome que a pessoa usa no WhatsApp.
// Recebe o id da conta, o nome exato do autor e o armazenamento (dá para trocar nos testes).
// Não devolve valor. Se o navegador bloquear o armazenamento, simplesmente não guarda.
export function lembrarAutor(idDaConta, nomeDoAutor, armazenamento = globalThis.localStorage) {
  const chave = chaveDa(idDaConta)
  const nome = String(nomeDoAutor || '').slice(0, 80)

  if (!chave || !nome) {
    return
  }

  try {
    armazenamento?.setItem(chave, nome)
  } catch {
    // Armazenamento cheio ou bloqueado: sem problema, a pessoa só escolhe de novo.
  }
}

// Lê o nome guardado.
// Recebe o id da conta e o armazenamento.
// Devolve o nome, ou vazio quando não há nada.
export function lerAutorLembrado(idDaConta, armazenamento = globalThis.localStorage) {
  const chave = chaveDa(idDaConta)

  if (!chave) {
    return ''
  }

  try {
    return String(armazenamento?.getItem(chave) || '')
  } catch {
    return ''
  }
}

// Apaga o nome guardado (a pessoa disse "Não sou eu").
// Recebe o id da conta e o armazenamento.
// Não devolve valor.
export function esquecerAutor(idDaConta, armazenamento = globalThis.localStorage) {
  const chave = chaveDa(idDaConta)

  if (!chave) {
    return
  }

  try {
    armazenamento?.removeItem(chave)
  } catch {
    // Sem armazenamento: nada para apagar.
  }
}

// Acha, entre os autores do arquivo, aquele que a pessoa já tinha escolhido antes.
// Primeiro procura o nome idêntico; se não achar, procura o mesmo nome sem acento/emoji,
// mas só se for UM autor só (dois iguais seria chute, e aí a pessoa escolhe).
// Recebe a lista de listarAutores e o nome lembrado.
// Devolve o "nome" exato do autor, ou vazio quando não há como ter certeza.
export function acharAutorLembrado(autores, lembrado) {
  if (!lembrado || !Array.isArray(autores)) {
    return ''
  }

  const identico = autores.find((autor) => autor.nome === lembrado)

  if (identico) {
    return identico.nome
  }

  const parecidos = autores.filter((autor) => nomeComparavel(autor.nome) === nomeComparavel(lembrado))
  return parecidos.length === 1 ? parecidos[0].nome : ''
}
