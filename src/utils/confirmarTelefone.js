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
