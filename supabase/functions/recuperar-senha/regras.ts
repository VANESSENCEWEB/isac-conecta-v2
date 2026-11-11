// =============================================================================
// REGRAS PURAS DA RECUPERAÇÃO DE SENHA (sem rede e sem banco: fácil de testar)
// =============================================================================

// Deixa só os números do telefone e tira o 55 da frente (o WhatsApp mostra com 55).
// Recebe o que a pessoa digitou. Devolve os dígitos com DDD (10 ou 11 números),
// ou vazio se o telefone não servir.
export function limparTelefone(texto: unknown): string {
  let digitos = String(texto ?? '').replace(/\D/g, '')

  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
    digitos = digitos.slice(2)
  }

  return /^[0-9]{10,11}$/.test(digitos) ? digitos : ''
}

// Deixa o código só com letras e números, em maiúsculas (aceita hífen e espaço).
// Recebe o que a pessoa digitou. Devolve o código limpo, ou vazio se não tiver 12 caracteres.
export function limparCodigo(texto: unknown): string {
  const limpo = String(texto ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  return limpo.length === 12 ? limpo : ''
}

// A mesma regra da senha do cadastro: 8+ caracteres, com letra e número.
// Recebe a senha. Devolve true ou false.
export function senhaValida(senha: unknown): boolean {
  const texto = typeof senha === 'string' ? senha : ''
  return texto.length >= 8 && texto.length <= 72 && /\p{L}/u.test(texto) && /[0-9]/.test(texto)
}
