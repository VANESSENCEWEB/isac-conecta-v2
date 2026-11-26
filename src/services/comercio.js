import { baseDasFotos, obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { fotosOrdenadas } from '../utils/converterAnuncio.js'
import { tipoDoErro } from '../utils/erroDoBanco.js'

// =============================================================================
// SERVIÇO DA ÁREA DO COMÉRCIO (Etapa 10a)
// Comércio: ver os próprios anúncios no ar, contratar destaque (pagamento SIMULADO, D08),
//           acompanhar os destaques, pedir e acompanhar o selo Verificado.
// Equipe:   decidir os pedidos de selo e os destaques (aprovar, recusar, retirar).
// O preço e todas as regras ficam no banco (migration 012): o app nunca manda o valor.
// =============================================================================

// Frases que o banco já escreve em português para a tela.
const MENSAGENS_DO_BANCO = ['Entre na sua conta', 'para comércios', 'suspensa', 'aceite o Termo', 'Escolha o plano',
  'anúncio seu', 'precisa estar no ar', 'já tem um destaque', 'Só a equipe', 'motivo', 'não encontrad', 'já foi decidido',
  'saiu do ar', 'Só dá para retirar', 'já tem o selo', 'pedido em análise', 'nome do comércio', 'endereço', 'Instagram']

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

// Pega o id de quem está logado.
// Recebe o cliente.
// Devolve o id, ou null.
async function idDaPessoa(supabase) {
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

// Os anúncios da pessoa que estão no ar (só eles podem ganhar destaque).
// Não recebe argumentos.
// Devolve { anuncios: [{ id, titulo, destaqueAte, preco, tipoPreco, categoria, foto }], erro }.
// A foto e o preço servem para mostrar cada produto na Área do comércio.
export async function listarMeusAnunciosNoAr() {
  if (!supabaseEstaConfigurado()) {
    return { anuncios: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const supabase = obterSupabase()
  const id = await idDaPessoa(supabase)
  const { data, error } = await supabase
    .from('anuncios')
    .select('id, titulo, destaque_ate, preco, tipo_preco, categorias ( slug ), anuncio_fotos ( id, caminho, ordem )')
    .eq('autor_id', id)
    .eq('status', 'ativo')
    .order('criado_em', { ascending: false })

  if (error) {
    return { anuncios: [], erro: mensagemDoErro(error) }
  }

  return { anuncios: (data || []).map(converterProduto), erro: '' }
}

// Arruma uma linha do banco no formato dos cartões da Área do comércio.
// Recebe a linha de anuncios. Só passa foto com endereço seguro (fotosOrdenadas).
// Devolve o produto. preco = null quer dizer "A combinar".
function converterProduto(linha) {
  const semPreco = linha.preco === null || linha.preco === undefined || linha.preco === ''

  return {
    id: linha.id,
    titulo: linha.titulo || '',
    destaqueAte: linha.destaque_ate,
    preco: semPreco ? null : Number(linha.preco),
    tipoPreco: linha.tipo_preco || 'valor',
    categoria: linha.categorias?.slug || 'produtos',
    foto: fotosOrdenadas(linha.anuncio_fotos, baseDasFotos())[0]?.url || '',
  }
}

// Os destaques da pessoa, do mais novo para o mais antigo (status e histórico de pagamentos).
// Não recebe argumentos.
// Devolve { destaques, erro }. Cada destaque traz o título do anúncio.
export async function listarMeusDestaques() {
  if (!supabaseEstaConfigurado()) {
    return { destaques: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const supabase = obterSupabase()
  const id = await idDaPessoa(supabase)
  const { data, error } = await supabase
    .from('destaques')
    .select('id, anuncio_id, plano, valor, status, inicio, fim, motivo, codigo_comprovante, criado_em, anuncios ( titulo )')
    .eq('perfil_id', id)
    .order('criado_em', { ascending: false })
    .limit(50)

  if (error) {
    return { destaques: [], erro: mensagemDoErro(error) }
  }

  return { destaques: data || [], erro: '' }
}

// Contrata o destaque (pagamento simulado). Nasce "em análise" (RN06).
// Recebe { anuncioId, plano: "Semanal" | "Mensal", aceitou }.
// Devolve { contrato: { id, plano, valor, dias, codigo }, erro }.
export async function contratarDestaque({ anuncioId, plano, aceitou }) {
  const { data, error } = await obterSupabase().rpc('contratar_destaque', {
    p_anuncio_id: anuncioId,
    p_plano: plano,
    p_aceitou: aceitou,
  })

  if (error) {
    return { contrato: null, erro: mensagemDoErro(error) }
  }

  return { contrato: data, erro: '' }
}

// O último pedido de selo da pessoa.
// Não recebe argumentos.
// Devolve { pedido, erro }. pedido = null quando ela nunca pediu.
export async function buscarMeuPedidoDeSelo() {
  if (!supabaseEstaConfigurado()) {
    return { pedido: null, erro: 'O app ainda não está ligado ao banco.' }
  }

  const supabase = obterSupabase()
  const id = await idDaPessoa(supabase)
  const { data, error } = await supabase
    .from('pedidos_selo')
    .select('id, nome_comercio, endereco, instagram, status, motivo, criado_em')
    .eq('perfil_id', id)
    .order('criado_em', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    return { pedido: null, erro: mensagemDoErro(error) }
  }

  return { pedido: data, erro: '' }
}

// Pede o selo Verificado.
// Recebe { nome, endereco, instagram }.
// Devolve { erro }, vazio quando deu certo.
export async function pedirSelo({ nome, endereco, instagram }) {
  const { error } = await obterSupabase().rpc('pedir_selo', {
    p_nome_comercio: nome.trim(),
    p_endereco: endereco.trim(),
    p_instagram: instagram.trim() || null,
  })

  return { erro: error ? mensagemDoErro(error) : '' }
}

// Equipe: pedidos de selo em análise, do mais antigo para o mais novo.
// Não recebe argumentos.
// Devolve { pedidos, erro }. Cada pedido traz o nome e o bairro da conta.
export async function listarPedidosDeSelo() {
  if (!supabaseEstaConfigurado()) {
    return { pedidos: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase()
    .from('pedidos_selo')
    .select('id, nome_comercio, endereco, instagram, criado_em, perfis ( nome, bairro, criado_em )')
    .eq('status', 'em_analise')
    .order('criado_em')
    .limit(100)

  if (error) {
    return { pedidos: [], erro: mensagemDoErro(error) }
  }

  return { pedidos: data || [], erro: '' }
}

// Equipe: aprova ou recusa (com motivo) um pedido de selo.
// Recebe { pedidoId, aprovar, motivo }.
// Devolve { erro }, vazio quando deu certo.
export async function decidirSelo({ pedidoId, aprovar, motivo = '' }) {
  const { error } = await obterSupabase().rpc('decidir_selo', {
    p_pedido_id: pedidoId,
    p_aprovar: aprovar,
    p_motivo: motivo.trim() || null,
  })

  return { erro: error ? mensagemDoErro(error) : '' }
}

// Equipe: destaques em análise e ativos (para aprovar, recusar ou retirar).
// Não recebe argumentos.
// Devolve { destaques, erro }. Cada destaque traz o anúncio e o nome do comércio.
export async function listarDestaquesDaEquipe() {
  if (!supabaseEstaConfigurado()) {
    return { destaques: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase()
    .from('destaques')
    .select('id, anuncio_id, plano, valor, status, inicio, fim, criado_em, anuncios ( titulo, status ), perfis ( nome )')
    .in('status', ['em_analise', 'ativo'])
    .order('criado_em')
    .limit(200)

  if (error) {
    return { destaques: [], erro: mensagemDoErro(error) }
  }

  return { destaques: data || [], erro: '' }
}

// Equipe: aprova, recusa ou retira um destaque.
// Recebe { destaqueId, acao: "aprovar" | "recusar" | "retirar", motivo }.
// Devolve { erro }, vazio quando deu certo.
export async function decidirDestaque({ destaqueId, acao, motivo = '' }) {
  const { error } = await obterSupabase().rpc('decidir_destaque', {
    p_destaque_id: destaqueId,
    p_acao: acao,
    p_motivo: motivo.trim() || null,
  })

  return { erro: error ? mensagemDoErro(error) : '' }
}
