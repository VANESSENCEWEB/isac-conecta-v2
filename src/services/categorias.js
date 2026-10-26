import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { tipoDoErro } from '../utils/erroDoBanco.js'

// =============================================================================
// SERVIÇO DAS CATEGORIAS (Etapa 9c)
// Ler: todos leem as ligadas; a equipe lê todas (regra do RLS no 003).
// Ligar, desligar e mudar a ordem: funções da migration 011, só para a equipe.
// O ícone e as cores de cada categoria ficam no app (src/dados/categorias.js).
// =============================================================================

const MENSAGENS_DO_BANCO = ['Só a equipe', 'pelo menos uma', 'não encontrada', 'desligada']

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

// Lista as categorias na ordem da vitrine.
// Não recebe argumentos.
// Devolve { categorias: [{ id, slug, nome, ordem, ativa }], erro }.
// Para quem não é da equipe, o banco já devolve só as ligadas.
export async function listarCategorias() {
  if (!supabaseEstaConfigurado()) {
    return { categorias: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase()
    .from('categorias')
    .select('id, slug, nome, ordem, ativa')
    .order('ordem')
    .order('id')

  if (error) {
    return { categorias: [], erro: mensagemDoErro(error) }
  }

  return { categorias: data || [], erro: '' }
}

// Os slugs das categorias ligadas, na ordem da vitrine.
// Não recebe argumentos.
// Devolve a lista de slugs, ou null se não deu para ler (aí a tela mostra todas, como antes).
export async function slugsDasCategoriasLigadas() {
  const { categorias, erro } = await listarCategorias()

  if (erro || !categorias.length) {
    return null
  }

  return categorias.filter((categoria) => categoria.ativa).map((categoria) => categoria.slug)
}

// Liga ou desliga uma categoria.
// Recebe o id e true (ligar) ou false (desligar).
// Devolve { erro }, vazio quando deu certo.
export async function ligarCategoria(id, ativa) {
  const { error } = await obterSupabase().rpc('ligar_categoria', { p_categoria_id: id, p_ativa: ativa })
  return { erro: error ? mensagemDoErro(error) : '' }
}

// Sobe (-1) ou desce (1) a categoria uma posição.
// Recebe o id e a direção.
// Devolve { erro }, vazio quando deu certo.
export async function moverCategoria(id, direcao) {
  const { error } = await obterSupabase().rpc('mover_categoria', { p_categoria_id: id, p_direcao: direcao })
  return { erro: error ? mensagemDoErro(error) : '' }
}
