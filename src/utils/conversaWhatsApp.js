// =============================================================================
// CONVERSA DO WHATSAPP (lida no próprio celular, antes de ir para a IA)
//
// Para que serve: quando o morador importa o .txt do grupo, o app pergunta
// "Qual desses é você?" e manda para a IA SÓ as mensagens dele.
// As mensagens dos outros nem saem do aparelho (LGPD: o app não processa
// dados de quem não pediu). Os anúncios dos outros ficam com o ISAC (convites, D15).
//
// Formatos que entendemos (os mesmos da Edge Function, em separar-mensagens.ts):
//   Android: 20/10/2026 08:14 - Jéssica: Vendo fogão...
//   iPhone:  [20/10/2026, 08:14:33] Jéssica: Vendo fogão...
// Uma linha sem data no começo é continuação da mensagem anterior.
// Avisos do WhatsApp ("Fulano entrou usando o link", "As mensagens temporárias
// foram ativadas") não contam como mensagem de ninguém.
// =============================================================================

// Começo de linha do Android: "20/10/2026 08:14 - Nome: texto"
const LINHA_ANDROID = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s+(\d{1,2}:\d{2})(?::\d{2})?(?:\s?[AP]M)?\s*-\s*([^:]{1,60}?):\s?(.*)$/i

// Começo de linha do iPhone: "[20/10/2026, 08:14:33] Nome: texto" (às vezes com ‎ antes)
const LINHA_IPHONE = /^‎?\[(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s+(\d{1,2}:\d{2})(?::\d{2})?(?:\s?[AP]M)?\]\s*([^:]{1,60}?):\s?(.*)$/i

// Linha com data e hora, mas sem "Nome:" = aviso do WhatsApp no Android
const LINHA_DE_SISTEMA = /^‎?\[?\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}/

// Lê o começo de uma linha.
// Recebe uma linha do .txt.
// Devolve { nome, conteudo } quando a linha começa uma mensagem, ou null.
function lerLinha(linha) {
  const partes = linha.match(LINHA_ANDROID) || linha.match(LINHA_IPHONE)
  if (!partes) {
    return null
  }
  return { nome: partes[3].trim(), conteudo: partes[4] }
}

// Diz se o conteúdo é um aviso do WhatsApp no formato do iPhone
// (começa com o caractere invisível ‎ e não é só um anexo "<anexado: ...>").
function ehAvisoDoWhatsApp(conteudo) {
  const semMarca = conteudo.replace(/^‎+/, '')
  return conteudo.startsWith('‎') && !semMarca.startsWith('<')
}

// Deixa o nome bonito para mostrar na tela: tira o "~ " do iPhone e os caracteres invisíveis.
// Recebe "~ Marcone 🙏". Devolve "Marcone 🙏".
export function nomeParaMostrar(nome) {
  return String(nome || '')
    .replace(/[‎‏⁨⁩]/g, '')
    .replace(/^~\s*/, '')
    .trim()
}

// Todas as quebras de linha que aparecem num .txt do WhatsApp.
// Além do "Enter" comum (\n, \r\n, \r), o iPhone às vezes usa caracteres especiais de
// quebra (U+2028 e U+2029). Sem tratar esses dois, a mensagem inteira virava uma linha
// "estranha" e a conversa era lida como 0 mensagens.
const QUEBRA_DE_LINHA = /\r\n|\r|\n|\u2028|\u2029/

// Divide o texto em linhas, entendendo todas as quebras acima.
// Recebe o texto. Devolve a lista de linhas.
export function quebrarLinhas(texto) {
  return String(texto || '').split(QUEBRA_DE_LINHA)
}

// Diz se o texto parece um .txt exportado do WhatsApp (data e hora no começo das linhas).
// Recebe o texto. Devolve true ou false.
export function pareceConversaDoWhatsApp(texto) {
  return quebrarLinhas(texto)
    .slice(0, 20)
    .some((linha) => lerLinha(linha) !== null)
}

// Separa a conversa em blocos: cada bloco é uma mensagem com todas as suas linhas.
// Recebe o texto. Devolve [{ nome, linhas: [...] }], sem os avisos do WhatsApp.
function separarBlocos(texto) {
  const blocos = []
  let ultimoFoiAviso = false

  for (const linha of quebrarLinhas(texto)) {
    const lida = lerLinha(linha)

    if (lida && ehAvisoDoWhatsApp(lida.conteudo)) {
      ultimoFoiAviso = true // aviso no formato do iPhone: pula
    } else if (lida) {
      ultimoFoiAviso = false
      blocos.push({ nome: lida.nome, linhas: [linha] })
    } else if (LINHA_DE_SISTEMA.test(linha)) {
      ultimoFoiAviso = true // aviso no formato do Android: pula
    } else if (!ultimoFoiAviso && blocos.length > 0) {
      blocos[blocos.length - 1].linhas.push(linha) // continuação da mensagem anterior
    }
  }

  return blocos
}

// Lista quem escreveu na conversa, para a pergunta "Qual desses é você?".
// Recebe o texto do .txt.
// Devolve [{ nome, nomeParaMostrar, mensagens }], de quem mais escreveu para quem menos.
// "nome" é o valor exato do arquivo: é ele que vai para filtrarPorAutor.
export function listarAutores(texto) {
  const contagem = new Map()

  for (const bloco of separarBlocos(texto)) {
    contagem.set(bloco.nome, (contagem.get(bloco.nome) || 0) + 1)
  }

  return [...contagem.entries()]
    .map(([nome, mensagens]) => ({ nome, nomeParaMostrar: nomeParaMostrar(nome), mensagens }))
    .sort((a, b) => b.mensagens - a.mensagens || a.nomeParaMostrar.localeCompare(b.nomeParaMostrar, 'pt-BR'))
}

// Marcador de anexo ("<anexado: 0003-PHOTO.jpg>") e mídia que o WhatsApp não exportou.
const ANEXO = /<(?:anexado|attached|anexo):[^>]*>/gi
const SEM_CONTEUDO = /^<?(mídia oculta|midia oculta|media omitted|imagem ocultada|figurinha omitida|áudio ocultado|vídeo omitido)>?$/i

// Diz se a mensagem tem algum texto (e não é só foto, áudio ou figurinha).
// Recebe o bloco ({ nome, linhas }).
// Devolve true quando sobra texto depois de tirar os anexos e os caracteres invisíveis.
function blocoTemTexto(bloco) {
  const conteudo = [lerLinha(bloco.linhas[0])?.conteudo ?? '', ...bloco.linhas.slice(1)]
    .join('\n')
    .replace(ANEXO, '')
    .replace(/[‎‏⁨⁩]/g, '')
    .trim()
  return conteudo !== '' && !SEM_CONTEUDO.test(conteudo)
}

// Guarda só as mensagens de uma pessoa que têm TEXTO, no mesmo formato do .txt
// (assim a Edge Function lê do mesmo jeito). Mensagens só com foto ficam de fora:
// a IA lê texto, e elas só ocupariam o limite de 8.000 caracteres.
// Recebe o texto e o "nome" escolhido (o valor exato que veio de listarAutores).
// Devolve o texto só com as mensagens dessa pessoa ('' se ela não tiver nenhuma com texto).
export function filtrarPorAutor(texto, nome) {
  return separarBlocos(texto)
    .filter((bloco) => bloco.nome === nome && blocoTemTexto(bloco))
    .map((bloco) => bloco.linhas.join('\n'))
    .join('\n')
}

// Deixa um nome comparável: sem acento, sem emoji, minúsculo e com um espaço só.
// Recebe o nome.
// Devolve o texto simplificado, por exemplo "Jéssica 🌸" vira "jessica".
export function nomeComparavel(nome) {
  return nomeParaMostrar(nome)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

// Tenta adivinhar qual autor é a pessoa logada, para marcar "Parece ser você".
// Não escolhe sozinha: só sugere, quem decide é a pessoa.
// Recebe a lista de listarAutores e a conta { nome, telefone } (telefone só com números).
// Devolve o "nome" exato do autor sugerido, ou vazio quando não dá para saber.
export function sugerirAutor(autores, { nome = '', telefone = '' } = {}) {
  const meuNome = nomeComparavel(nome)
  const meuTelefone = String(telefone || '').replace(/\D/g, '')

  // 1. No Android, quem não está nos contatos aparece pelo número: "+55 81 99999-0000".
  if (meuTelefone.length >= 10) {
    const peloNumero = autores.find((autor) => String(autor.nome).replace(/\D/g, '').endsWith(meuTelefone))

    if (peloNumero) {
      return peloNumero.nome
    }
  }

  // 2. O nome igual ao da conta (sem acento e sem emoji). Só vale se for um autor só.
  if (meuNome.length >= 2) {
    const peloNome = autores.filter((autor) => nomeComparavel(autor.nome) === meuNome)

    if (peloNome.length === 1) {
      return peloNome[0].nome
    }
  }

  // 3. O primeiro nome da conta igual ao primeiro nome de um autor só.
  //    Ex.: conta "Vanessa Rafaella" e autor "Vanessa Lima 🌸". É só uma sugestão: a pessoa confirma.
  const primeiroNome = meuNome.split(' ')[0]

  if (primeiroNome.length >= 3) {
    const peloPrimeiroNome = autores.filter((autor) => nomeComparavel(autor.nome).split(' ')[0] === primeiroNome)

    if (peloPrimeiroNome.length === 1) {
      return peloPrimeiroNome[0].nome
    }
  }

  return ''
}

// Filtra a lista de autores pelo que a pessoa digitou na busca.
// Acha por pedaço do nome ou apelido (sem acento, sem emoji, sem diferença de maiúscula)
// e por pedaço do número (só os números digitados, a partir de 3).
// Recebe a lista de autores e o texto da busca.
// Devolve a lista filtrada na mesma ordem (a lista inteira se a busca estiver vazia).
export function filtrarAutores(autores, busca = '') {
  const termo = nomeComparavel(busca)
  const digitos = String(busca).replace(/\D/g, '')

  if (!termo && !digitos) {
    return autores
  }

  return autores.filter((autor) => {
    const achouNome = termo.length > 0 && nomeComparavel(autor.nome).includes(termo)
    const achouNumero = digitos.length >= 3 && String(autor.nome).replace(/\D/g, '').includes(digitos)

    return achouNome || achouNumero
  })
}
