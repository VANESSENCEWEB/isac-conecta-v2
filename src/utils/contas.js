// =============================================================================
// CONTAS (regras puras da tela Usuários, sem falar com o banco)
// A suspensão, os textos e o link do aviso pelo WhatsApp. O banco confere de novo
// (supabase/migrations/011_usuarios_e_categorias.sql): esta parte só deixa a tela clara.
// =============================================================================

export const LIMITE_MOTIVO_SUSPENSAO = 300

// Prazos que a equipe escolhe. dias: null = sem prazo (até a equipe reativar).
export const PRAZOS_DE_SUSPENSAO = [
  { dias: 1, rotulo: '1 dia' },
  { dias: 7, rotulo: '7 dias' },
  { dias: 30, rotulo: '30 dias' },
  { dias: null, rotulo: 'Sem prazo' },
]

// Motivos prontos (a equipe pode editar o texto antes de confirmar).
export const MOTIVOS_DE_SUSPENSAO = [
  'Anúncios com sinais de golpe.',
  'Anúncios repetidos depois de avisos da equipe.',
  'Itens proibidos nos Termos de uso.',
  'Uso de dados de outra pessoa.',
  'Ofensas a outros moradores.',
]

// Filtros da lista de contas.
export const FILTROS_DE_CONTA = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'suspensas', rotulo: 'Suspensas' },
  { id: 'comercio', rotulo: 'Comércio' },
  { id: 'equipe', rotulo: 'Equipe' },
]

// Diz se a conta está suspensa agora.
// Recebe a data do fim da suspensão (texto ISO, "infinity" ou null) e "agora".
// Devolve true ou false.
export function estaSuspensa(suspensoAte, agora = new Date()) {
  if (!suspensoAte) {
    return false
  }

  if (suspensoAte === 'infinity') {
    return true
  }

  const fim = new Date(suspensoAte)
  return !Number.isNaN(fim.getTime()) && fim > agora
}

// Escreve até quando vai a suspensão: "até 02/11/2026" ou "sem prazo".
// Recebe a data do fim (texto ISO ou "infinity").
// Devolve o texto.
export function textoDaSuspensao(suspensoAte) {
  if (suspensoAte === 'infinity') {
    return 'sem prazo'
  }

  const fim = new Date(suspensoAte)

  if (Number.isNaN(fim.getTime())) {
    return ''
  }

  return `até ${fim.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
}

// Confere a suspensão antes de mandar para o banco.
// Recebe { dias, motivo }.
// Devolve a frase do problema, ou vazio quando dá para enviar.
export function erroDaSuspensao({ dias, motivo = '' }) {
  if (!PRAZOS_DE_SUSPENSAO.some((prazo) => prazo.dias === dias)) {
    return 'Escolha o prazo.'
  }

  const texto = motivo.trim()

  if (texto.length < 3) {
    return 'Escreva o motivo. A pessoa vai ler esse texto no app.'
  }

  if (texto.length > LIMITE_MOTIVO_SUSPENSAO) {
    return `O motivo pode ter até ${LIMITE_MOTIVO_SUSPENSAO} caracteres.`
  }

  return ''
}

// Monta o link do aviso pelo WhatsApp (abre o WhatsApp do ISAC com a mensagem pronta).
// Recebe o telefone da conta (10 ou 11 dígitos, com DDD) e o nome.
// Devolve a URL, ou vazio se o telefone não estiver certo.
export function linkDoAviso(telefone, nome) {
  const numero = String(telefone || '').replace(/\D/g, '')

  if (!/^[0-9]{10,11}$/.test(numero)) {
    return ''
  }

  const primeiroNome = String(nome || '').trim().split(/\s+/)[0] || ''
  const mensagem = `Olá${primeiroNome ? `, ${primeiroNome}` : ''}! Aqui é a equipe do ISAC Conecta. Precisamos falar sobre os seus anúncios.`
  return `https://wa.me/55${numero}?text=${encodeURIComponent(mensagem)}`
}

// Monta o link do WhatsApp com a senha provisória, para a equipe mandar para a pessoa.
// Recebe o telefone da conta (só números, com DDD), o nome e a senha provisória.
// Devolve o link (https://wa.me/55...?text=...) ou vazio se o telefone ou a senha não servirem.
// A mensagem é codificada com encodeURIComponent.
export function linkDaSenhaProvisoria(telefone, nome, senha) {
  const numero = String(telefone || '').replace(/\D/g, '')
  const senhaLimpa = String(senha || '').trim()

  if (!/^[0-9]{10,11}$/.test(numero) || !senhaLimpa) {
    return ''
  }

  const primeiroNome = String(nome || '').trim().split(/\s+/)[0] || ''
  const mensagem =
    `Olá${primeiroNome ? `, ${primeiroNome}` : ''}! Aqui é a equipe do ISAC Conecta. ` +
    `Esta é a sua senha provisória: ${senhaLimpa}\n\n` +
    'Entre no app com o seu telefone e essa senha. Depois, em Perfil → Trocar senha, escolha uma senha só sua, ' +
    'e em Meus dados gere um novo código de recuperação. Não passe a senha para ninguém.'

  return `https://wa.me/55${numero}?text=${encodeURIComponent(mensagem)}`
}

// Limpa o texto da busca de contas: tira o que pode quebrar o filtro do banco.
// Recebe o texto digitado.
// Devolve { tipo: "telefone" | "nome" | "", valor }.
export function lerBuscaDeConta(texto) {
  const limpo = String(texto || '').trim()
  const digitos = limpo.replace(/\D/g, '')

  if (digitos.length >= 4 && digitos.length === limpo.replace(/[\s()+-]/g, '').length) {
    // Tira o 55 do Brasil: o banco guarda só DDD + número.
    return { tipo: 'telefone', valor: digitos.length > 11 && digitos.startsWith('55') ? digitos.slice(2) : digitos }
  }

  const nome = limpo.replace(/[^\p{L}\p{N} '-]/gu, '').slice(0, 40)
  return { tipo: nome.length >= 2 ? 'nome' : '', valor: nome }
}
