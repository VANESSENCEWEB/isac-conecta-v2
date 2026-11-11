// =============================================================================
// CONFIRMAR O TELEFONE PELO WHATSAPP (D24) · funções simples, sem banco
// O banco (migration 017) gera o código e a equipe confirma.
// Aqui ficam só as contas e os textos, para poder testar sem internet.
// =============================================================================

// O telefone da conta conta como confirmado? (mesma regra do banco, privado.telefone_confirmado)
// Recebe { confirmadoEm, papel, verificado }.
// Devolve true quando: confirmou pelo código, é da equipe, ou é comércio com selo Verificado.
export function telefoneEstaConfirmado({ confirmadoEm = null, papel = '', verificado = false } = {}) {
  return Boolean(confirmadoEm) || papel === 'moderador' || Boolean(verificado)
}

// Mostra o código em dois blocos, para ler e conferir mais fácil: "482913" → "482 913".
// Recebe o código. Devolve o texto formatado (ou vazio, se não for um código de 6 números).
export function formatarCodigo(codigo) {
  const digitos = String(codigo || '').replace(/\D/g, '')
  return digitos.length === 6 ? `${digitos.slice(0, 3)} ${digitos.slice(3)}` : ''
}

// A mensagem que já vai escrita no WhatsApp.
// Recebe o código. Devolve o texto (com o código sem espaço, para a equipe copiar).
export function montarMensagemDeConfirmacao(codigo) {
  const digitos = String(codigo || '').replace(/\D/g, '')
  return `Olá, ISAC! Quero confirmar meu WhatsApp no ISAC Conecta. Meu código é ${digitos}.`
}

// O link que abre o WhatsApp do ISAC com a mensagem pronta.
// Recebe o número do ISAC (só números, com 55) e o código.
// Devolve o link "https://wa.me/...?text=..." (texto codificado com encodeURIComponent),
// ou vazio se faltar o número ou o código.
export function montarLinkDeConfirmacao(numeroIsac, codigo) {
  const numero = String(numeroIsac || '').replace(/\D/g, '')

  if (!numero || !formatarCodigo(codigo)) {
    return ''
  }

  return `https://wa.me/${numero}?text=${encodeURIComponent(montarMensagemDeConfirmacao(codigo))}`
}

// Os 4 últimos números do telefone, para a pessoa conferir de qual número mandar.
// Recebe o telefone. Devolve "7777" (ou vazio). Nunca devolve o telefone inteiro.
export function finalDoTelefone(telefone) {
  const digitos = String(telefone || '').replace(/\D/g, '')
  return digitos.length >= 4 ? digitos.slice(-4) : ''
}

// Traduz o erro do banco ao gerar o código para uma frase simples.
// Recebe o erro. Devolve a frase (sem SQL nem código de erro).
export function mensagemDoErroDoCodigo(erro) {
  const texto = String(erro?.message || erro || '').toLowerCase()

  if (texto.includes('espere um minuto')) {
    return 'Você acabou de gerar um código. Espere um minuto para gerar outro.'
  }

  if (texto.includes('entre na sua conta') || texto.includes('jwt')) {
    return 'Entre na sua conta para confirmar o telefone.'
  }

  if (texto.includes('failed to fetch') || texto.includes('network') || texto.includes('load failed')) {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  if (texto.includes('gerar_codigo_telefone') || texto.includes('does not exist') || texto.includes('could not find')) {
    return 'A confirmação ainda não está ligada no banco. Avise a equipe do ISAC.'
  }

  return 'Não foi possível gerar o código agora. Tente de novo.'
}

// =============================================================================
// LADO DA EQUIPE (etapa 3): conferir a mensagem que chegou no WhatsApp do ISAC
// =============================================================================

// Limpa o número de quem mandou a mensagem, do jeito que o WhatsApp mostra.
// Recebe o texto colado: "+55 81 98888-7777", "5581988887777", "(81) 9 8888-7777"...
// Devolve só DDD + número ("81988887777"), sem o 55 do Brasil. No máximo 11 números.
export function telefoneDoRemetente(texto) {
  let digitos = String(texto || '').replace(/\D/g, '')

  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
    digitos = digitos.slice(2)
  }

  return digitos.slice(0, 11)
}

// Acha o código de 6 números no que a equipe colou.
// Recebe só o código ("482913", "482 913") ou a mensagem inteira
// ("Olá, ISAC! ... Meu código é 482913.").
// Devolve os 6 números, ou vazio se não achar exatamente um código.
export function codigoDaMensagem(texto) {
  const limpo = String(texto || '')

  // Só números (com ou sem espaço no meio): é o próprio código.
  const soNumeros = limpo.replace(/[\s.-]/g, '')
  if (/^\d{6}$/.test(soNumeros)) {
    return soNumeros
  }

  // Mensagem inteira: procura "123456" ou "123 456" sozinho no meio do texto.
  const achados = [...limpo.matchAll(/(?<!\d)(\d{3})\s?(\d{3})(?!\d)/g)].map((achado) => achado[1] + achado[2])
  const unicos = [...new Set(achados)]

  return unicos.length === 1 ? unicos[0] : ''
}

// O link para avisar a pessoa que o WhatsApp dela foi confirmado.
// Recebe o telefone (só DDD + número). Devolve o link wa.me, ou vazio se o número não servir.
export function linkDeConfirmado(telefone) {
  const numero = telefoneDoRemetente(telefone)

  if (!/^\d{10,11}$/.test(numero)) {
    return ''
  }

  const mensagem = 'Pronto! Seu WhatsApp foi confirmado no ISAC Conecta. Já pode publicar o seu anúncio.'
  return `https://wa.me/55${numero}?text=${encodeURIComponent(mensagem)}`
}

// Frases que o banco já escreve em português para a equipe (confirmar_telefone).
const FRASES_DO_BANCO = ['Só a equipe', 'Nenhuma conta', 'ainda não gerou', 'venceu', 'Muitas tentativas']

// Traduz o erro do banco ao confirmar para uma frase simples.
// Recebe o erro. Devolve a frase (sem SQL nem código de erro).
export function mensagemDoErroDaConfirmacao(erro) {
  const original = String(erro?.message || erro || '')
  const texto = original.toLowerCase()

  const frase = FRASES_DO_BANCO.find((trecho) => original.includes(trecho))
  if (frase) {
    return original
  }

  if (texto.includes('failed to fetch') || texto.includes('network') || texto.includes('load failed')) {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  if (texto.includes('confirmar_telefone') || texto.includes('does not exist') || texto.includes('could not find')) {
    return 'A confirmação ainda não está ligada no banco. Rode a migration 017 no Supabase.'
  }

  return 'Não foi possível confirmar agora. Tente de novo.'
}
