import { baseDasFotos, obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { converterAnuncio } from '../utils/converterAnuncio.js'
import { tipoDoErro } from '../utils/erroDoBanco.js'
import { mudancasDaEdicao } from '../utils/meusAnuncios.js'

// =============================================================================
// SERVIÇO DE MEUS ANÚNCIOS (Etapa 8)
// A pessoa vê, edita, encerra e exclui SÓ os anúncios dela.
// Quem garante isso é o banco (RLS): mesmo pedindo o id de outra pessoa, nada volta.
// O gatilho aplicar_regras_do_anuncio põe o anúncio editado de volta em "pendente".
// =============================================================================

const COLUNAS = `
  id, titulo, descricao, preco, tipo_preco, whatsapp, bairro, cidade, detalhes,
  origem, destaque_ate, criado_em, atualizado_em, status, motivo_moderacao, mensagem_moderacao,
  categorias ( slug ),
  anuncio_fotos ( id, caminho, ordem )
`

// Traduz o erro do banco numa frase curta para a tela.
// Recebe o erro.
// Devolve a frase.
function mensagemDoErro(erro) {
  const texto = String(erro?.message || '').toLowerCase()

  if (texto.includes('não pode mais ser editado')) {
    return 'Este anúncio não pode mais ser editado. Publique um novo.'
  }

  if (texto.includes('suspensa')) {
    return 'Sua conta está suspensa e não pode editar agora.'
  }

  if (tipoDoErro(erro) === 'rede') {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  return 'Não foi possível concluir agora. Tente de novo.'
}

// Pega o id de quem está logado.
// Recebe o cliente do Supabase.
// Devolve o id, ou null.
async function idDaPessoa(supabase) {
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

// Converte a linha do banco no anúncio das telas, com os campos da moderação.
// Recebe a linha.
// Devolve o anúncio com status, motivo, mensagem e as datas.
function montarMeuAnuncio(linha) {
  return {
    ...converterAnuncio(linha, new Date(), baseDasFotos()),
    status: linha.status,
    motivo: linha.motivo_moderacao || '',
    mensagem: linha.mensagem_moderacao || '',
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
  }
}

// Lista todos os anúncios da pessoa logada, de todos os status.
// Não recebe argumentos.
// Devolve { anuncios, erro }.
export async function listarMeusAnuncios() {
  if (!supabaseEstaConfigurado()) {
    return { anuncios: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const supabase = obterSupabase()
  const pessoaId = await idDaPessoa(supabase)

  if (!pessoaId) {
    return { anuncios: [], erro: 'Entre na sua conta para ver seus anúncios.' }
  }

  const { data, error } = await supabase
    .from('anuncios')
    .select(COLUNAS)
    .eq('autor_id', pessoaId)
    .order('atualizado_em', { ascending: false })
    .limit(200)

  if (error) {
    return { anuncios: [], erro: mensagemDoErro(error) }
  }

  return { anuncios: (data || []).map(montarMeuAnuncio), erro: '' }
}

// Busca um anúncio da pessoa logada.
// Recebe o id.
// Devolve { anuncio, erro }. anuncio é null se não existir ou não for dela.
export async function buscarMeuAnuncio(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) {
    return { anuncio: null, erro: '' }
  }

  const supabase = obterSupabase()
  const pessoaId = await idDaPessoa(supabase)

  if (!pessoaId) {
    return { anuncio: null, erro: 'Entre na sua conta.' }
  }

  const { data, error } = await supabase
    .from('anuncios')
    .select(COLUNAS)
    .eq('id', id)
    .eq('autor_id', pessoaId)
    .maybeSingle()

  if (error) {
    return { anuncio: null, erro: mensagemDoErro(error) }
  }

  return { anuncio: data ? montarMeuAnuncio(data) : null, erro: '' }
}

// Busca o id numérico de uma categoria (o banco guarda o número).
// Recebe o cliente e o slug ("produtos").
// Devolve o id, ou null.
async function idDaCategoria(supabase, slug) {
  const { data } = await supabase.from('categorias').select('id').eq('slug', slug).maybeSingle()
  return data?.id ?? null
}

// Salva a edição. O banco põe o anúncio de volta em "pendente" (vai para a moderação).
// O WhatsApp e os campos da moderação não vão (veja mudancasDaEdicao).
// Recebe o id e o formulário da tela (já conferido com errosDaEdicao).
// Devolve { erro }, vazio quando deu certo.
export async function salvarEdicao(id, formulario) {
  const supabase = obterSupabase()
  const categoriaId = await idDaCategoria(supabase, formulario.categoria)

  if (!categoriaId) {
    return { erro: 'Não achamos essa categoria. Escolha outra.' }
  }

  const { data, error } = await supabase
    .from('anuncios')
    .update(mudancasDaEdicao(formulario, categoriaId))
    .eq('id', id)
    .select('id')

  if (error) {
    return { erro: mensagemDoErro(error) }
  }

  if (!data?.length) {
    return { erro: 'Não foi possível salvar. O anúncio pode não ser mais seu.' }
  }

  return { erro: '' }
}

// Encerra o anúncio: ele sai da vitrine e não volta.
// Recebe o id.
// Devolve { erro }.
export async function encerrarAnuncio(id) {
  const { data, error } = await obterSupabase()
    .from('anuncios')
    .update({ status: 'encerrado' })
    .eq('id', id)
    .select('id')

  if (error || !data?.length) {
    return { erro: error ? mensagemDoErro(error) : 'Não foi possível encerrar.' }
  }

  return { erro: '' }
}

// Exclui o anúncio de vez (com o texto original, as fotos e o histórico, em cascata).
// Recebe o id.
// Devolve { erro }.
export async function excluirAnuncio(id) {
  const { data, error } = await obterSupabase().from('anuncios').delete().eq('id', id).select('id')

  if (error || !data?.length) {
    return { erro: error ? mensagemDoErro(error) : 'Não foi possível excluir.' }
  }

  return { erro: '' }
}
