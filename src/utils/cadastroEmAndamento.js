// =============================================================================
// CADASTRO EM ANDAMENTO
// Ao criar a conta, a pessoa já fica logada. Mas a tela de Cadastro ainda precisa
// mostrar o código de recuperação (só aparece uma vez). Sem este aviso, a rota
// "só para visitante" mandaria a pessoa embora antes de ela anotar o código.
//
// É uma variável simples, só na memória desta aba: recarregar a página zera.
// =============================================================================

let emAndamento = false

// Liga ou desliga o aviso.
// Recebe true (cadastro em andamento) ou false.
// Não devolve valor.
export function marcarCadastroEmAndamento(valor) {
  emAndamento = Boolean(valor)
}

// Pergunta se a tela de Cadastro ainda está terminando o serviço dela.
// Não recebe argumentos.
// Devolve true ou false.
export function cadastroEstaEmAndamento() {
  return emAndamento
}
