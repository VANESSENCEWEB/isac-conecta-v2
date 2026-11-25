import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { telefoneEstaConfirmado } from '../utils/confirmarTelefone.js'
import { estaSuspensa, lerBuscaDeConta } from '../utils/contas.js'
import { tipoDoErro } from '../utils/erroDoBanco.js'
import { fraseDaFuncao } from './auth.js'

// =============================================================================
// SERVIÇO DE USUÁRIOS (Etapa 9c · tela da equipe)
// Ler: a equipe lê perfis e perfis_privados de todos (o RLS só deixa a equipe ver
// o telefone e o papel dos outros). Suspender e reativar: funções da migration 011.
// =============================================================================

const POR_PAGINA = 50

// Código de erro do Postgres para "essa coluna não existe" (a migration 017 ainda não rodou).
const COLUNA_NAO_EXISTE = '42703'

// As colunas da tabela privada que a equipe lê.
// Recebe se pede também a confirmação do telefone (só existe depois da 017).
// Devolve o trecho do select.
function colunasPrivadas(comConfirmacao) {
  return comConfirmacao
    ? 'telefone, papel, suspenso_ate, motivo_suspensao, telefone_confirmado_em'
    : 'telefone, papel, suspenso_ate, motivo_suspensao'
}

// Roda a consulta com a coluna da confirmação; se o banco ainda não tem a 017, roda de novo sem ela.
// Recebe a função que monta a consulta (recebe as colunas privadas).
// Devolve o resultado do Supabase ({ data, error }).
async function comConfirmacaoSePuder(montarConsulta) {
  const resultado = await montarConsulta(colunasPrivadas(true))

  if (resultado.error?.code === COLUNA_NAO_EXISTE) {
    return montarConsulta(colunasPrivadas(false))
  }

  return resultado
}

// Mensagens que o banco já escreve em português para a tela.
const MENSAGENS_DO_BANCO = ['Só a equipe', 'própria conta', 'motivo', 'prazo', 'equipe do ISAC', 'não encontrada']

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

// Converte a linha do banco no formato da tela.
// Recebe a linha (perfis + perfis_privados + contagem de anúncios).
// Devolve { id, nome, bairro, verificado, desde, telefone, papel, suspensoAte, motivoSuspensao, suspensa,
//   telefoneConfirmado, anuncios }. telefoneConfirmado é null quando o banco ainda não tem a 017.
function converterConta(linha) {
  const privado = linha.perfis_privados || {}
  const temConfirmacao = 'telefone_confirmado_em' in privado

  return {
    id: linha.id,
    nome: linha.nome || '',
    bairro: linha.bairro || '',
    verificado: Boolean(linha.verificado),
    foto: linha.foto || '',
    desde: linha.criado_em,
    telefone: privado.telefone || '',
    papel: privado.papel || 'morador',
    suspensoAte: privado.suspenso_ate || null,
    motivoSuspensao: privado.motivo_suspensao || '',
    suspensa: estaSuspensa(privado.suspenso_ate),
    telefoneConfirmado: temConfirmacao
      ? telefoneEstaConfirmado({ confirmadoEm: privado.telefone_confirmado_em, papel: privado.papel, verificado: linha.verificado })
      : null,
    anuncios: linha.anuncios?.[0]?.count ?? 0,
  }
}

// Lista as contas para a equipe, com busca e filtro.
// Recebe { busca, filtro: "todas" | "suspensas" | "comercio" | "equipe" }.
// Devolve { contas, erro }.
export async function listarContas({ busca = '', filtro = 'todas' } = {}) {
  if (!supabaseEstaConfigurado()) {
    return { contas: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const pesquisa = lerBuscaDeConta(busca)

  // Monta a consulta com as colunas privadas pedidas.
  // Recebe o trecho das colunas. Devolve a consulta (o Supabase só busca quando alguém espera por ela).
  function montarConsulta(colunas) {
    // "!inner" faz o filtro na tabela privada valer para a lista inteira.
    let consulta = obterSupabase()
      .from('perfis')
      .select(`
        id, nome, bairro, verificado, criado_em, foto,
        perfis_privados!inner ( ${colunas} ),
        anuncios!anuncios_autor_id_fkey ( count )
      `)
      .order('criado_em', { ascending: false })
      .limit(POR_PAGINA)

    if (pesquisa.tipo === 'telefone') {
      consulta = consulta.like('perfis_privados.telefone', `%${pesquisa.valor}%`)
    } else if (pesquisa.tipo === 'nome') {
      consulta = consulta.ilike('nome', `%${pesquisa.valor}%`)
    }

    if (filtro === 'suspensas') {
      consulta = consulta.gt('perfis_privados.suspenso_ate', new Date().toISOString())
    } else if (filtro === 'comercio') {
      consulta = consulta.eq('perfis_privados.papel', 'comercio')
    } else if (filtro === 'equipe') {
      consulta = consulta.eq('perfis_privados.papel', 'moderador')
    }

    return consulta
  }

  const { data, error } = await comConfirmacaoSePuder(montarConsulta)

  if (error) {
    return { contas: [], erro: mensagemDoErro(error) }
  }

  return { contas: (data || []).map(converterConta), erro: '' }
}

// Suspende uma conta (RN10).
// Recebe { perfilId, dias (1 a 365, ou null = sem prazo), motivo }.
// Devolve { ate, erro }. ate é a data do fim ("infinity" quando é sem prazo).
export async function suspenderConta({ perfilId, dias, motivo }) {
  const { data, error } = await obterSupabase().rpc('suspender_conta', {
    p_perfil_id: perfilId,
    p_dias: dias,
    p_motivo: motivo.trim(),
  })

  if (error) {
    return { ate: null, erro: mensagemDoErro(error) }
  }

  return { ate: data, erro: '' }
}

// Tira a suspensão de uma conta.
// Recebe o id da conta.
// Devolve { erro }, vazio quando deu certo.
export async function reativarConta(perfilId) {
  const { error } = await obterSupabase().rpc('reativar_conta', { p_perfil_id: perfilId })
  return { erro: error ? mensagemDoErro(error) : '' }
}

// A suspensão da própria conta (para avisar no Publicar e no Perfil).
// Não recebe argumentos.
// Devolve { suspensa, ate, motivo }. Se não der para ler, devolve suspensa: false
// (o banco barra de qualquer jeito: este aviso é só para a pessoa entender).
export async function buscarMinhaSuspensao() {
  if (!supabaseEstaConfigurado()) {
    return { suspensa: false, ate: null, motivo: '' }
  }

  const supabase = obterSupabase()
  const { data: sessao } = await supabase.auth.getUser()
  const id = sessao?.user?.id

  if (!id) {
    return { suspensa: false, ate: null, motivo: '' }
  }

  const { data } = await supabase
    .from('perfis_privados')
    .select('suspenso_ate, motivo_suspensao')
    .eq('id', id)
    .maybeSingle()

  return {
    suspensa: estaSuspensa(data?.suspenso_ate),
    ate: data?.suspenso_ate || null,
    motivo: data?.motivo_suspensao || '',
  }
}

// Equipe: remove uma foto de perfil imprópria (D23). Apaga o arquivo e volta para as iniciais.
// Recebe o id da conta e o caminho da foto.
// Devolve { erro }, vazio quando deu certo.
export async function removerFotoDaConta(perfilId, caminho) {
  const supabase = obterSupabase()
  const { data, error } = await supabase.from('perfis').update({ foto: null }).eq('id', perfilId).select('id')

  if (error || !data?.length) {
    return { erro: 'Não foi possível remover a foto agora.' }
  }

  if (caminho) {
    await supabase.storage.from('avatares').remove([caminho])
  }

  return { erro: '' }
}

// Equipe: uma conta só, com os anúncios dela (página /equipe/usuarios/:id).
// Recebe o id da conta.
// Devolve { conta, anuncios, erro }. conta = null quando não existe.
// anuncios: [{ id, titulo, status, criadoEm }], do mais novo para o mais antigo.
export async function buscarContaParaEquipe(perfilId) {
  if (!supabaseEstaConfigurado()) {
    return { conta: null, anuncios: [], erro: 'O app ainda não está ligado ao banco.' }
  }

  const supabase = obterSupabase()
  const [perfil, anuncios] = await Promise.all([
    comConfirmacaoSePuder((colunas) => supabase
      .from('perfis')
      .select(`
        id, nome, bairro, verificado, criado_em, foto,
        perfis_privados ( ${colunas} ),
        anuncios!anuncios_autor_id_fkey ( count )
      `)
      .eq('id', perfilId)
      .maybeSingle()),
    supabase
      .from('anuncios')
      .select('id, titulo, status, criado_em')
      .eq('autor_id', perfilId)
      .order('criado_em', { ascending: false })
      .limit(50),
  ])

  if (perfil.error || anuncios.error) {
    return { conta: null, anuncios: [], erro: mensagemDoErro(perfil.error || anuncios.error) }
  }

  return {
    conta: perfil.data ? converterConta(perfil.data) : null,
    anuncios: (anuncios.data || []).map((linha) => ({ id: linha.id, titulo: linha.titulo, status: linha.status, criadoEm: linha.criado_em })),
    erro: '',
  }
}

// Equipe: gera uma senha provisória para uma conta que perdeu a senha e o código de recuperação (D25, camada 2).
// Quem decide se a equipe pode é o banco e a Edge Function, não esta tela.
// Recebe o id da conta.
// Devolve { senha, nome, aviso, erro }. A senha só vem desta vez: o banco não guarda.
// Não escreve a senha em lugar nenhum (nem no console).
export async function gerarSenhaProvisoria(perfilId) {
  if (!supabaseEstaConfigurado()) {
    return { senha: '', nome: '', aviso: '', erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase().functions.invoke('senha-provisoria', {
    body: { perfil_id: perfilId },
  })

  if (error) {
    const frase = await fraseDaFuncao(error)
    const semConexao = String(error?.message || '').toLowerCase().includes('failed to send')

    return {
      senha: '',
      nome: '',
      aviso: '',
      erro:
        frase ||
        (semConexao
          ? 'Sem conexão. Verifique a internet e tente de novo.'
          : 'Não deu para gerar a senha agora. Tente de novo em instantes.'),
    }
  }

  if (!data?.ok || typeof data.senha !== 'string' || !data.senha) {
    return { senha: '', nome: '', aviso: '', erro: 'Não deu para gerar a senha agora. Tente de novo em instantes.' }
  }

  return { senha: data.senha, nome: String(data.nome || ''), aviso: String(data.aviso || ''), erro: '' }
}
