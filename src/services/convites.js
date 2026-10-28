import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { tipoDoErro } from '../utils/erroDoBanco.js'

// =============================================================================
// SERVIÇO DOS CONVITES (Etapa 9d · decisão D15)
// Equipe: importar (insert na tabela convites), ver a fila, Convidar, registrar SAIR e descartar.
// Dono do anúncio: ver o convite pelo link, aceitar (logado) ou "Não quero" (sem conta).
// Todas as regras ficam no banco (migration 005): um convite por pessoa, quem pediu SAIR
// nunca mais recebe, o link não mostra nome nem telefone, só o dono do telefone aceita.
// =============================================================================

// Frases que o banco já escreve em português para a tela.
const MENSAGENS_DO_BANCO = ['Só a equipe', 'Convite não encontrado', 'não quer receber', 'já foi aceito', 'já foi mandado',
  'pediu para não ser contatada', 'já recebeu um convite', 'Entre na sua conta', 'confirme que o anúncio', 'não vale mais',
  'telefone terminado', 'Telefone inválido', 'suspensa', 'desligada', 'só muda pelos botões', 'não pode mais ser editado']

// Traduz o erro do banco numa frase curta.
// Recebe o erro.
// Devolve a frase.
function mensagemDoErro(erro) {
  const texto = String(erro?.message || '')

  if (MENSAGENS_DO_BANCO.some((trecho) => texto.includes(trecho))) {
    return texto
  }

  if (tipoDoErro(erro) === 'rede') {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  return 'Não foi possível concluir agora. Tente de novo.'
}

// Busca o id numérico de cada categoria ligada (a IA devolve o slug).
// Não recebe argumentos.
// Devolve { ids: Map slug → id, erro }.
export async function idsDasCategorias() {
  const { data, error } = await obterSupabase().from('categorias').select('id, slug').eq('ativa', true)

  if (error) {
    return { ids: new Map(), erro: mensagemDoErro(error) }
  }

  return { ids: new Map((data || []).map((categoria) => [categoria.slug, categoria.id])), erro: '' }
}

// Grava os rascunhos importados do grupo.
// Recebe as linhas prontas (de linhaDoConvite em src/utils/convites.js).
// Devolve { criados, erro }. criados = quantas linhas entraram (quem pediu SAIR nem entra).
export async function importarConvites(linhas) {
  if (!linhas.length) {
    return { criados: 0, erro: 'Escolha pelo menos um anúncio.' }
  }

  const { data, error } = await obterSupabase().from('convites').insert(linhas).select('id')

  if (error) {
    return { criados: 0, erro: mensagemDoErro(error) }
  }

  return { criados: data?.length || 0, erro: '' }
}

// A fila da equipe: convites ainda não respondidos e dentro do prazo.
// Não recebe argumentos.
// Devolve { convites, erro }.
export async function listarFilaDeConvites() {
  if (!supabaseEstaConfigurado()) {
    return { convites: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase()
    .from('convites')
    .select(`
      id, codigo, grupo, nome_no_grupo, telefone, status, bloqueio, alerta,
      titulo, preco, tipo_preco, bairro, expira_em, convidado_em, criado_em,
      categorias ( slug )
    `)
    .in('status', ['rascunho', 'convidado'])
    .gt('expira_em', new Date().toISOString())
    .order('criado_em')
    .limit(300)

  if (error) {
    return { convites: [], erro: mensagemDoErro(error) }
  }

  return { convites: data || [], erro: '' }
}

// "Convidar": marca o convite como mandado (todos os rascunhos da mesma pessoa vão juntos).
// Recebe o id de um dos convites da pessoa.
// Devolve { codigo, erro }. O código monta o link /convite/:codigo.
export async function marcarConviteEnviado(conviteId) {
  const { data, error } = await obterSupabase().rpc('convite_marcar_enviado', { p_convite_id: conviteId })

  if (error) {
    return { codigo: '', erro: mensagemDoErro(error) }
  }

  return { codigo: data, erro: '' }
}

// A pessoa respondeu SAIR no WhatsApp do ISAC: nunca mais recebe convite.
// Recebe o telefone (do jeito que estiver).
// Devolve { erro }, vazio quando deu certo.
export async function registrarSair(telefone) {
  const { error } = await obterSupabase().rpc('registrar_nao_contatar', { p_telefone: telefone })
  return { erro: error ? mensagemDoErro(error) : '' }
}

// Descarta um rascunho que a equipe não quer convidar (apaga a linha e os dados dela).
// Recebe o id.
// Devolve { erro }, vazio quando deu certo.
export async function descartarConvite(conviteId) {
  const { error } = await obterSupabase().from('convites').delete().eq('id', conviteId).eq('status', 'rascunho')
  return { erro: error ? mensagemDoErro(error) : '' }
}

// Abre o convite pelo link (qualquer pessoa, mesmo sem conta).
// Recebe o código.
// Devolve { convite, erro }. convite = null quando o link venceu ou já foi respondido.
export async function verConvite(codigo) {
  if (!supabaseEstaConfigurado()) {
    return { convite: null, erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase().rpc('ver_convite', { p_codigo: codigo })

  if (error) {
    return { convite: null, erro: mensagemDoErro(error) }
  }

  return { convite: data || null, erro: '' }
}

// "Publicar meus anúncios": cria os anúncios em nome de quem está logado (nascem pendentes).
// Recebe o código, o aceite da responsabilidade e o bairro (usado se o anúncio não tiver).
// Devolve { ids, erro }.
export async function aceitarConvite(codigo, aceitou, bairro = '') {
  const { data, error } = await obterSupabase().rpc('aceitar_convite', {
    p_codigo: codigo,
    p_aceitou: aceitou,
    p_bairro: bairro.trim() || null,
  })

  if (error) {
    return { ids: [], erro: mensagemDoErro(error) }
  }

  return { ids: data || [], erro: '' }
}

// "Não quero": recusa tudo e põe o telefone na lista de não contatar.
// Recebe o código.
// Devolve { erro }, vazio quando deu certo.
export async function recusarConvite(codigo) {
  const { error } = await obterSupabase().rpc('recusar_convite', { p_codigo: codigo })
  return { erro: error ? mensagemDoErro(error) : '' }
}
