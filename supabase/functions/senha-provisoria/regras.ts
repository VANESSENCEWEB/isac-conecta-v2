// =============================================================================
// REGRAS PURAS DA SENHA PROVISÓRIA (sem rede e sem banco: fácil de testar)
// =============================================================================

// A mesma regra da senha do cadastro: 8+ caracteres, com letra e número.
// Recebe a senha. Devolve true ou false.
export function senhaValida(senha: unknown): boolean {
  const texto = typeof senha === 'string' ? senha : ''
  return texto.length >= 8 && texto.length <= 72 && /\p{L}/u.test(texto) && /[0-9]/.test(texto)
}

// Confere se o texto tem o formato de um id de conta (uuid).
// Recebe o que veio no pedido. Devolve o id em minúsculas, ou vazio se não servir.
export function limparIdDaConta(texto: unknown): string {
  const id = typeof texto === 'string' ? texto.trim().toLowerCase() : ''
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id) ? id : ''
}

// Letras e números fáceis de ler e de digitar pelo celular: sem 0, O, 1 e I (que se confundem).
// São 32 símbolos: 256 é divisível por 32, então "byte % 32" não favorece nenhum.
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// Sorteador de verdade do computador. Nos testes, um sorteador falso entra no lugar.
// Recebe quantos bytes quer. Devolve os bytes sorteados.
export function sortearBytes(quantidade: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(quantidade))
}

// Gera a senha provisória: 10 caracteres, sempre com letra e número (regra da senha do app).
// Recebe o sorteador (opcional: só os testes passam um).
// Devolve a senha, ex.: "K7QM4TXD9H".
export function gerarSenhaProvisoria(sortear: (quantidade: number) => Uint8Array = sortearBytes): string {
  // Quase sempre dá certo na 1ª vez; repetir só garante letra e número juntos.
  for (let tentativa = 0; tentativa < 50; tentativa++) {
    let senha = ''
    for (const byte of sortear(10)) {
      senha += ALFABETO[byte % 32]
    }

    if (senhaValida(senha)) {
      return senha
    }
  }

  throw new Error('Não deu para sortear a senha.')
}
