import { baseDasFotos, obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { converterAnuncio } from '../utils/converterAnuncio.js'
import { buscarPerfil, entrar, sair } from './auth.js'

// =============================================================================
// SERVIÇO DA MODERAÇÃO (Etapa 9)
// Só a equipe do ISAC usa. Quem decide quem pode ler e mudar é o banco (RLS):
// se uma pessoa que não é moderadora chamar estas funções, o banco devolve vazio
// ou recusa. A checagem da tela é só para a experiência ficar clara.
// =============================================================================

// O que a fila e a análise precisam ler.
// anuncio_texto_original e anuncio_alerta_ia só a moderação (e o dono) conseguem ler.
const COLUNAS_DA_MODERACAO = `
  id, titulo, descricao, preco, tipo_preco, whatsapp, bairro, cidade, detalhes,
  origem, grupo_duplicado, destaque_ate, criado_em, status, autor_id,
  categorias ( slug ),
  perfis!anuncios_autor_id_fkey ( nome, verificado, criado_em, foto ),
  anuncio_fotos ( id, caminho, ordem ),
  anuncio_texto_original ( texto_original ),
  anuncio_alerta_ia ( alerta )
`

// Traduz o erro do banco para uma frase curta, sem mostrar SQL.
// Recebe o erro.
// Devolve a frase.
function mensagemDoErro(erro) {
  const texto = String(erro?.message || '').toLowerCase()

  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  // As mensagens das regras do banco já estão em português e podem ir para a tela.
  if (texto.includes('já foi decidido') || texto.includes('escolha o motivo') || texto.includes('só a equipe')) {
    return erro.message
  }

  return 'Não foi possível concluir agora. Tente de novo.'
}

// Junta as partes que vêm de outras tabelas ao anúncio já convertido.
// Recebe a linha do banco e os grupos repetidos (Map de grupo para quantidade).
// Devolve o anúncio com textoOriginal, alertaIa, status, criadoEm e repetidos.
function montarItemDaModeracao(linha, repetidos = new Map()) {
  const base = converterAnuncio(linha, new Date(), baseDasFotos())
  const quantos = linha.grupo_duplicado ? repetidos.get(linha.grupo_duplicado) || 1 : 1

  return {
    ...base,
    status: linha.status,
    criadoEm: linha.criado_em,
    autorId: linha.autor_id, // para abrir a página da conta de quem publicou
    fotoAutor: linha.perfis?.foto || '', // foto de perfil de quem publicou (a moderação pode ver)
    textoOriginal: linha.anuncio_texto_original?.texto_original || '',
    alertaIa: linha.anuncio_alerta_ia?.alerta || '',
    repetidos: quantos > 1 ? quantos - 1 : 0, // quantos outros anúncios iguais existem
  }
}

// Conta quantos anúncios existem em cada grupo de repetidos (RN04).
// Recebe o cliente e a lista de grupos.
// Devolve um Map de grupo para quantidade. Se der erro, devolve vazio (a fila continua).
async function contarRepetidos(supabase, grupos) {
  const contagem = new Map()

  if (grupos.length === 0) {
    return contagem
  }

  const { data, error } = await supabase.from('anuncios').select('grupo_duplicado').in('grupo_duplicado', grupos)

  if (error) {
    return contagem
  }

  for (const linha of data || []) {
    contagem.set(linha.grupo_duplicado, (contagem.get(linha.grupo_duplicado) || 0) + 1)
  }

  return contagem
}

// Entra com telefone e senha e confere se a conta é da equipe do ISAC (RF30).
// Recebe { telefone, senha } (telefone só com números).
// Devolve { erro }, vazio quando entrou. Se a conta não for da equipe, sai de novo.
export async function entrarDaEquipe({ telefone, senha }) {
  const resultado = await entrar({ telefone, senha })

  if (resultado.erro) {
    return { erro: resultado.erro }
  }

  const { data } = await obterSupabase().auth.getUser()
  const perfil = data?.user?.id ? await buscarPerfil(data.user.id) : null

  if (perfil?.papel !== 'moderador') {
    await sair()
    return { erro: 'Esta conta não é da equipe do ISAC. Use a entrada comum do app.' }
  }

  return { erro: '' }
}

// Lista os anúncios esperando decisão, do mais antigo para o mais novo (RF31).
// Não recebe argumentos.
// Devolve { anuncios, erro }.
export async function listarFila() {
  if (!supabaseEstaConfigurado()) {
    return { anuncios: [], erro: 'O app ainda não está ligado ao banco neste computador.' }
  }

  const supabase = obterSupabase()
  const { data, error } = await supabase
    .from('anuncios')
    .select(COLUNAS_DA_MODERACAO)
    .eq('status', 'pendente')
    .order('criado_em', { ascending: true })
    .limit(100)

  if (error) {
    return { anuncios: [], erro: mensagemDoErro(error) }
  }

  const grupos = [...new Set((data || []).map((linha) => linha.grupo_duplicado).filter(Boolean))]
  const repetidos = await contarRepetidos(supabase, grupos)

  return { anuncios: (data || []).map((linha) => montarItemDaModeracao(linha, repetidos)), erro: '' }
}

// Busca um anúncio para a tela de Análise, com o histórico de decisões.
// Recebe o id.
// Devolve { anuncio, historico, erro }. anuncio é null se não existir.
export async function buscarParaAnalise(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) {
    return { anuncio: null, historico: [], erro: '' }
  }

  const supabase = obterSupabase()
  const { data, error } = await supabase.from('anuncios').select(COLUNAS_DA_MODERACAO).eq('id', id).maybeSingle()

  if (error) {
    return { anuncio: null, historico: [], erro: mensagemDoErro(error) }
  }

  if (!data) {
    return { anuncio: null, historico: [], erro: '' }
  }

  const repetidos = await contarRepetidos(supabase, data.grupo_duplicado ? [data.grupo_duplicado] : [])
  const { data: log } = await supabase
    .from('moderacao_log')
    .select('acao, motivo, mensagem, criado_em')
    .eq('anuncio_id', id)
    .order('criado_em', { ascending: false })
    .limit(20)

  return { anuncio: montarItemDaModeracao(data, repetidos), historico: log || [], erro: '' }
}

// Aprova, pede ajuste ou recusa (RF32 e RF33). Tudo acontece numa função do banco:
// muda o anúncio e grava no histórico juntos.
// Recebe { anuncioId, acao, motivo, mensagem }. acao: "aprovar", "ajuste" ou "recusar".
// Devolve { status, erro }. status é o novo status do anúncio.
export async function moderarAnuncio({ anuncioId, acao, motivo = '', mensagem = '' }) {
  const { data, error } = await obterSupabase().rpc('moderar_anuncio', {
    p_anuncio_id: anuncioId,
    p_acao: acao,
    p_motivo: motivo || null,
    p_mensagem: mensagem || null,
  })

  if (error) {
    return { status: '', erro: mensagemDoErro(error) }
  }

  return { status: data, erro: '' }
}
