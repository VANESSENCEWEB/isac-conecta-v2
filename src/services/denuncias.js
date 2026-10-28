import { baseDasFotos, obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { converterAnuncio } from '../utils/converterAnuncio.js'
import { agruparDenuncias } from '../utils/denuncias.js'
import { tipoDoErro } from '../utils/erroDoBanco.js'

// =============================================================================
// SERVIÇO DAS DENÚNCIAS (Etapa 9b)
// Denunciar: qualquer pessoa, pela função denunciar_anuncio (migration 010), que confere
// o motivo, o status do anúncio e o abuso (uma por conta, limite para visitantes).
// Ler e resolver: só a equipe do ISAC (o RLS esconde as denúncias de todo o resto).
// =============================================================================

// Mensagens que o banco escreve para a pessoa (já em português) e podem ir para a tela.
const MENSAGENS_DO_BANCO = ['já denunciou', 'próprio anúncio', 'não está no ar', 'muitas denúncias', 'Escolha', 'Só a equipe', 'não tem denúncias']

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

// Denuncia um anúncio (funciona com ou sem conta).
// Recebe o id do anúncio, o motivo da lista e o detalhe (opcional).
// Devolve { erro }, vazio quando deu certo.
export async function denunciarAnuncio(anuncioId, motivo, detalhe = '') {
  if (!supabaseEstaConfigurado()) {
    return { erro: 'O app ainda não está ligado ao banco.' }
  }

  const { error } = await obterSupabase().rpc('denunciar_anuncio', {
    p_anuncio_id: anuncioId,
    p_motivo: motivo,
    p_detalhe: detalhe.trim() || null,
  })

  return { erro: error ? mensagemDoErro(error) : '' }
}

// Lista as denúncias abertas, juntas por anúncio (tela da equipe, RF34).
// Não recebe argumentos.
// Devolve { grupos, erro }. Cada grupo traz o anúncio já no formato das telas.
export async function listarDenunciasAbertas() {
  if (!supabaseEstaConfigurado()) {
    return { grupos: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase()
    .from('denuncias')
    .select(`
      anuncio_id, perfil_id, motivo, detalhe, criado_em,
      anuncios (
        id, titulo, descricao, preco, tipo_preco, whatsapp, bairro, cidade, detalhes,
        origem, destaque_ate, criado_em, status, autor_id,
        categorias ( slug ),
        perfis!anuncios_autor_id_fkey ( nome, verificado, criado_em ),
        anuncio_fotos ( id, caminho, ordem )
      )
    `)
    .eq('status', 'aberta')
    .order('criado_em', { ascending: false })
    .limit(300)

  if (error) {
    return { grupos: [], erro: mensagemDoErro(error) }
  }

  const grupos = agruparDenuncias(data || [])
    .filter((grupo) => grupo.linhaDoAnuncio)
    .map(({ linhaDoAnuncio, ...grupo }) => ({
      ...grupo,
      anuncio: { ...converterAnuncio(linhaDoAnuncio, new Date(), baseDasFotos()), status: linhaDoAnuncio.status, autorId: linhaDoAnuncio.autor_id },
    }))

  return { grupos, erro: '' }
}

// Conta as denúncias abertas (para o resumo do Perfil da equipe).
// Não recebe argumentos.
// Devolve o número, ou null se não deu para contar.
export async function contarDenunciasAbertas() {
  if (!supabaseEstaConfigurado()) {
    return null
  }

  const { count, error } = await obterSupabase()
    .from('denuncias')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'aberta')

  return error ? null : count
}

// Decide sobre as denúncias de um anúncio: manter no ar ou retirar (recusado).
// Recebe { anuncioId, acao: "manter" | "retirar", motivo, mensagem }.
// Devolve { status, erro }. status é como o anúncio ficou.
export async function resolverDenuncias({ anuncioId, acao, motivo = '', mensagem = '' }) {
  const { data, error } = await obterSupabase().rpc('resolver_denuncias', {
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
