// =============================================================================
// ÁREA DO COMÉRCIO (regras puras, sem falar com o banco) · Etapa 10a
// Os planos, a situação de cada destaque, as conferências do selo e o comprovante.
// O banco confere tudo de novo e é ele quem decide o preço
// (supabase/migrations/012_comercio.sql): os números daqui só aparecem na tela.
// =============================================================================

// Os planos de destaque (D22). Os mesmos preços estão em privado.plano_de_destaque no banco.
export const PLANOS_DE_DESTAQUE = [
  { id: 'Semanal', dias: 7, valor: 15, resumo: '7 dias em destaque' },
  { id: 'Mensal', dias: 30, valor: 30, resumo: '30 dias em destaque · sai a R$ 1 por dia' },
]

export const AVISO_SEM_GARANTIA = 'O ISAC não garante número de contatos nem de vendas.'

// Procura um plano pelo nome.
// Recebe "Semanal" ou "Mensal".
// Devolve o plano, ou null.
export function buscarPlano(id) {
  return PLANOS_DE_DESTAQUE.find((plano) => plano.id === id) || null
}

// Escreve um valor em reais: 15 → "R$ 15,00".
// Recebe o número.
// Devolve o texto.
export function emReais(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

// A situação de um destaque para a tela.
// Recebe a linha da tabela destaques ({ status, inicio, fim, motivo }) e "agora".
// Devolve { id, texto, classe } com as cores do semáforo (D18).
export function situacaoDoDestaque(destaque, agora = new Date()) {
  const inicio = destaque.inicio ? new Date(destaque.inicio) : null
  const fim = destaque.fim ? new Date(destaque.fim) : null

  if (destaque.status === 'em_analise') {
    return { id: 'em_analise', texto: 'Em análise', classe: 'pendente' }
  }

  if (destaque.status === 'removido') {
    // Sem início = nunca foi ao ar (recusado); com início = foi retirado.
    return inicio
      ? { id: 'removido', texto: 'Retirado pela equipe', classe: 'recusado' }
      : { id: 'recusado', texto: 'Recusado', classe: 'recusado' }
  }

  if (destaque.status === 'ativo' && fim && fim > agora) {
    if (inicio && inicio > agora) {
      return { id: 'agendado', texto: `Começa em ${dataCurta(inicio)}`, classe: 'ativo' }
    }

    return { id: 'ativo', texto: `Ativo · ${textoDosDias(fim, agora)}`, classe: 'ativo' }
  }

  return { id: 'expirado', texto: 'Expirado', classe: 'encerrado' }
}

// Quantos dias faltam: "falta 1 dia", "faltam 5 dias" ou "acaba hoje".
// Recebe a data do fim e "agora".
// Devolve o texto.
export function textoDosDias(fim, agora = new Date()) {
  const dias = Math.ceil((new Date(fim).getTime() - agora.getTime()) / 86400000)

  if (dias <= 0) {
    return 'acaba hoje'
  }

  return dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`
}

// Data curta: "27/10/2026".
// Recebe a data.
// Devolve o texto, ou vazio.
export function dataCurta(data) {
  const valor = new Date(data)
  return Number.isNaN(valor.getTime()) ? '' : valor.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// O "código Pix" de teste mostrado na tela. NÃO é um Pix de verdade e não paga nada:
// é só um texto com a palavra TESTE, para a demonstração (D08).
// Recebe o plano.
// Devolve o texto.
export function codigoPixDeTeste(plano) {
  return `PIX-DE-TESTE-ISAC-CONECTA-${String(plano?.id || '').toUpperCase()}-SEM-COBRANCA`
}

// Confere o pedido do selo antes de mandar para o banco.
// Recebe { nome, endereco, instagram }.
// Devolve { campo, texto } do primeiro problema, ou null quando dá para enviar.
export function erroDoPedidoDeSelo({ nome = '', endereco = '', instagram = '' }) {
  const nomeLimpo = nome.trim()
  const enderecoLimpo = endereco.trim()
  const conta = instagram.trim().replace(/^@/, '')

  if (nomeLimpo.length < 2 || nomeLimpo.length > 80) {
    return { campo: 'nome', texto: 'Escreva o nome do comércio.' }
  }

  if (enderecoLimpo.length < 5 || enderecoLimpo.length > 160) {
    return { campo: 'endereco', texto: 'Escreva o endereço do ponto (rua, número e bairro).' }
  }

  if (conta && !/^[A-Za-z0-9._]{1,30}$/.test(conta)) {
    return { campo: 'instagram', texto: 'Escreva só o @ da conta, como @padaria.do.cabo.' }
  }

  return null
}

// Link seguro para o Instagram do comércio (só abre instagram.com).
// Recebe o @ guardado no banco.
// Devolve a URL, ou vazio se o @ não estiver no formato certo.
export function linkDoInstagram(conta) {
  const limpo = String(conta || '').replace(/^@/, '')
  return /^[A-Za-z0-9._]{1,30}$/.test(limpo) ? `https://www.instagram.com/${limpo}/` : ''
}

// O texto do comprovante de TESTE para baixar (sem valor fiscal).
// Recebe { codigo, plano, valor, titulo, contratadoEm, inicio, fim }.
// Devolve o texto.
export function textoDoComprovante({ codigo, plano, valor, titulo, contratadoEm, inicio, fim }) {
  return [
    'ISAC CONECTA · COMPROVANTE DE TESTE',
    'AMBIENTE DE TESTE: pagamento simulado, nenhum valor foi cobrado. Sem valor fiscal.',
    '',
    `Código: ${codigo}`,
    `Anúncio: ${titulo}`,
    `Plano: ${plano} (${emReais(valor)})`,
    `Contratado em: ${dataCurta(contratadoEm)}`,
    inicio && fim ? `Destaque de ${dataCurta(inicio)} a ${dataCurta(fim)}` : 'Destaque: aguardando a análise da equipe do ISAC',
    '',
    AVISO_SEM_GARANTIA,
  ].join('\n')
}
