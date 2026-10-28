// =============================================================================
// SEPARAR MENSAGENS
// Transforma o texto colado (ou o .txt exportado do WhatsApp) numa lista de
// mensagens, já SEM o nome de quem escreveu (LGPD: a IA não precisa do nome).
//
// Formatos do .txt do WhatsApp que entendemos:
//   Android:          20/10/2026 08:14 - Jéssica: Vendo fogão...
//   iPhone:           [20/10/2026, 08:14:33] Jéssica: Vendo fogão...
//   iPhone em inglês: [10/20/26, 8:14:33 AM] Jéssica: Vendo fogão...
//   (o "nome" pode ser um telefone, quando a pessoa não está nos contatos)
// Uma linha sem data no começo é continuação da mensagem anterior.
//
// Avisos do próprio WhatsApp ("Você entrou usando o link", "As mensagens
// temporárias foram ativadas"...) são ignorados. No iPhone eles aparecem com o
// nome do GRUPO como autor e o texto começa com um caractere invisível (\u200e):
//   [21/10/2026, 14:23:59] Grupo de vendas: \u200eVocê entrou usando o link do grupo
// =============================================================================

// Uma mensagem pronta para ser analisada.
export type Mensagem = {
  indice: number   // posição na conversa (0, 1, 2...), usada para ligar a resposta da IA à mensagem
  texto: string    // o conteúdo, sem o nome de quem escreveu
  pessoa: string   // apelido anônimo ("pessoa-1"), só para achar repetidos da mesma pessoa
  autor?: string   // nome como aparece no grupo. SÓ existe no modo convites (moderador) e NUNCA vai para a IA
}

export type OpcoesSeparar = {
  manterAutor?: boolean // true só no modo convites: guarda o nome de quem escreveu, para o ISAC convidar
}

// Começo de linha do Android: "20/10/2026 08:14 - Nome: texto" (ano com 2 ou 4 dígitos)
const LINHA_ANDROID = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s+(\d{1,2}:\d{2})(?::\d{2})?(?:\s?[AP]M)?\s*-\s*([^:]{1,60}?):\s?(.*)$/i

// Começo de linha do iPhone: "[20/10/2026, 08:14:33] Nome: texto"
const LINHA_IPHONE = /^‎?\[(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s+(\d{1,2}:\d{2})(?::\d{2})?(?:\s?[AP]M)?\]\s*([^:]{1,60}?):\s?(.*)$/i

// Linha com data e hora, mas SEM "Nome:" = aviso do próprio WhatsApp
// ("Fulano entrou usando o link", "As mensagens são protegidas..."). É ignorada.
const LINHA_DE_SISTEMA = /^\u200e?\[?\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}/

// Conteúdos que aparecem como mensagem de alguém, mas não têm texto útil.
// A mensagem inteira precisa ser só isso (^...$), para não apagar anúncio que cite essas palavras.
const MENSAGENS_SEM_CONTEUDO = [
  /^<?(mídia oculta|midia oculta|media omitted|imagem ocultada|figurinha omitida|áudio ocultado|vídeo omitido)>?$/i,
  /^(esta mensagem foi apagada|mensagem apagada|você apagou esta mensagem|this message was deleted)\.?$/i,
  // Mensagem que o celular não conseguiu baixar (aparece quando quem exportou não tem o histórico)
  /^aguardando (por essa |esta )?mensagem/i,
  // Marcadores vazios entre < >: "<Mensagem de unknown>", "<Mídia oculta>", "<attached: ...>"
  /^<[^>]{1,60}>$/,
]

// Todas as quebras de linha de um .txt do WhatsApp. O iPhone às vezes usa U+2028 e U+2029
// no lugar do "Enter" comum; sem tratar esses dois, a conversa era lida como 0 mensagens.
const QUEBRA_DE_LINHA = /\r\n|\r|\n|\u2028|\u2029/

// Diz se o texto parece um .txt exportado do WhatsApp (tem data e hora no começo das linhas).
export function pareceExportacaoDoWhatsApp(texto: string): boolean {
  const linhas = texto.split(QUEBRA_DE_LINHA).slice(0, 20)
  return linhas.some((linha) => LINHA_ANDROID.test(linha) || LINHA_IPHONE.test(linha))
}

// Marcador de anexo que o .txt traz no fim da mensagem: "<anexado: 0003-VIDEO.mp4>".
// Ele é tirado do texto (a IA não precisa do nome do arquivo).
const MARCADOR_DE_ANEXO = /\u200e?<(?:anexado|attached|anexo):[^>]*>/gi

// Diz se o conteúdo é um aviso do WhatsApp no formato do iPhone
// (o texto começa com o caractere invisível \u200e e não é só um anexo).
// Recebe o conteúdo da linha (depois do "Nome:").
// Devolve true quando é aviso do sistema.
function ehAvisoDoWhatsApp(conteudo: string): boolean {
  const semMarca = conteudo.replace(/^\u200e+/, '')
  return conteudo.startsWith('\u200e') && !semMarca.startsWith('<')
}

// Diz se a mensagem não tem conteúdo útil (mídia oculta, apagada).
function ehMensagemSemConteudo(texto: string): boolean {
  return MENSAGENS_SEM_CONTEUDO.some((regra) => regra.test(texto.trim()))
}

// Lê o .txt do WhatsApp.
// Recebe o texto inteiro. Devolve as mensagens, sem nomes (a não ser com manterAutor).
function separarExportacao(texto: string, manterAutor: boolean): Mensagem[] {
  const mensagens: Mensagem[] = []
  const apelidos = new Map<string, string>() // nome real → "pessoa-N" (o nome real não sai desta função)

  let ultimaFoiAviso = false // a linha sem data depois de um aviso também é aviso

  for (const linha of texto.split(QUEBRA_DE_LINHA)) {
    const partes = linha.match(LINHA_ANDROID) || linha.match(LINHA_IPHONE)

    if (partes && ehAvisoDoWhatsApp(partes[4])) {
      ultimaFoiAviso = true // aviso do WhatsApp no formato do iPhone: pula
    } else if (partes) {
      ultimaFoiAviso = false
      const nome = partes[3].trim()
      if (!apelidos.has(nome)) apelidos.set(nome, `pessoa-${apelidos.size + 1}`)
      const mensagem: Mensagem = { indice: mensagens.length, texto: partes[4], pessoa: apelidos.get(nome) as string }
      if (manterAutor) mensagem.autor = nome.replace(/^~\s*/, '').replace(/[\u200e\u2068\u2069]/g, '').trim()
      mensagens.push(mensagem)
    } else if (LINHA_DE_SISTEMA.test(linha)) {
      ultimaFoiAviso = true // aviso do WhatsApp no formato do Android: pula
    } else if (!ultimaFoiAviso && mensagens.length > 0 && linha.trim() !== '') {
      // Linha sem data: continuação da mensagem anterior (mensagem com "Enter" no meio)
      mensagens[mensagens.length - 1].texto += '\n' + linha
    }
  }

  return mensagens
}

// Lê o texto colado à mão.
// Se tiver linha em branco, cada bloco é uma mensagem. Senão, cada linha é uma mensagem.
function separarTextoColado(textoOriginal: string): Mensagem[] {
  const texto = textoOriginal.replace(/\u2028|\u2029/g, '\n')
  const temBlocos = /\n\s*\n/.test(texto)
  const pedacos = temBlocos ? texto.split(/\n\s*\n/) : texto.split(/\r?\n/)

  return pedacos
    .map((pedaco) => pedaco.trim())
    .filter((pedaco) => pedaco !== '')
    .map((pedaco, indice) => ({ indice, texto: pedaco, pessoa: 'pessoa-1' }))
}

// Esconde dados que a IA não precisa ver: e-mails, CPFs e menções "@5581...".
// O telefone de contato do anúncio continua (ele é o WhatsApp do anúncio).
export function esconderDadosSensiveis(texto: string): string {
  return texto
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[cpf]')
    .replace(/@⁨?\+?\d[\d\s-]{7,}⁩?/g, '@[contato]')
    .replace(MARCADOR_DE_ANEXO, '')
    // Aviso de mídia colado no fim do texto ("... 270,00 imagem ocultada"): sai do anúncio
    .replace(/\s*<?(imagem ocultada|mídia oculta|midia oculta|vídeo omitido|áudio ocultado|figurinha omitida)>?\s*$/i, '')
    .replace(/‎|‏|⁨|⁩/g, '') // caracteres invisíveis que o WhatsApp coloca
    .trim()
}

// Função principal deste arquivo.
// Recebe o texto (colado ou .txt) e as opções. Devolve as mensagens limpas, sem as automáticas.
export function separarMensagens(texto: string, opcoes: OpcoesSeparar = {}): Mensagem[] {
  const brutas = pareceExportacaoDoWhatsApp(texto)
    ? separarExportacao(texto, opcoes.manterAutor === true)
    : separarTextoColado(texto)

  return brutas
    .map((mensagem) => ({ ...mensagem, texto: esconderDadosSensiveis(mensagem.texto) }))
    .filter((mensagem) => mensagem.texto !== '' && !ehMensagemSemConteudo(mensagem.texto))
    .map((mensagem, indice) => ({ ...mensagem, indice })) // renumera depois de tirar as automáticas
}
