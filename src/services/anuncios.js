import { baseDasFotos, obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { converterAnuncio, limparTextoDaBusca, tirarAcentos } from '../utils/converterAnuncio.js'
import { enviarFotos } from './fotos.js'
import { tipoDoErro } from '../utils/erroDoBanco.js'
import { ordenarSemelhantes } from '../utils/semelhantes.js'
import {
  alertaParaGuardar,
  idsDosGrupos,
  montarLinhaAnuncio,
  textoOriginalParaGuardar,
} from '../utils/rascunhoAnuncio.js'

// =============================================================================
// SERVIÇO DOS ANÚNCIOS
// Quem publica é a pessoa, depois de revisar (RN05). A IA não grava nada.
// Criar: criarAnuncios (etapa 7).
// Ler a vitrine: buscarAnuncios, buscarDestaques, buscarAnuncio e listarBairros (etapa 6).
// =============================================================================

// Traduz o erro do Supabase para uma frase curta.
// Recebe o erro da API.
// Devolve a frase. Não devolve SQL, código nem o texto do anúncio.
function mensagemDoErro(erro) {
  const texto = String(erro?.message || erro || '').toLowerCase()

  if (texto.includes('failed to fetch') || texto.includes('network') || texto.includes('load failed')) {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  if (texto.includes('jwt') || texto.includes('not authenticated') || texto.includes('session')) {
    return 'Entre na sua conta para publicar.'
  }

  if (texto.includes('titulo')) {
    return 'O título precisa ter entre 3 e 80 caracteres.'
  }

  if (texto.includes('whatsapp')) {
    return 'O WhatsApp precisa ter DDD, só números.'
  }

  if (texto.includes('bairro')) {
    return 'Informe o bairro.'
  }

  if (texto.includes('preco') || texto.includes('preço') || texto.includes('tipo_preco')) {
    return 'Confira o preço. Se não tiver valor, deixe em branco.'
  }

  if (texto.includes('desligada')) {
    return 'Esta categoria está desligada no momento. Escolha outra.'
  }

  if (texto.includes('categoria')) {
    return 'Escolha uma categoria.'
  }

  if (texto.includes('suspens')) {
    return 'Sua conta está suspensa e não pode publicar agora.'
  }

  // A regra do telefone confirmado (migration 017) aparece como recusa do RLS.
  if (texto.includes('row-level security') || erro?.code === '42501') {
    return 'Confirme seu WhatsApp antes de publicar. Volte ao começo do Publicar para confirmar.'
  }

  return 'Não foi possível enviar agora. Tente de novo.'
}

// O banco recusa o alerta vindo do navegador de propósito.
// O teste "Morador não grava alerta da IA" (supabase/testes/rls_testes.sql)
// garante que só a função do servidor grava essa tabela. A gente tenta mesmo assim,
// como a etapa pede, e segue em frente se o banco disser não.
// Recebe o erro do insert.
// Devolve true quando a recusa é a regra de segurança, não uma falha de rede.
function bancoRecusouAlerta(erro) {
  const codigo = String(erro?.code || '')
  const mensagem = String(erro?.message || '').toLowerCase()
  return codigo === '42501'
    || mensagem.includes('row-level security')
    || mensagem.includes('permission denied')
    || mensagem.includes('rls')
}

// Busca o id numérico de cada categoria (o banco guarda o número, a IA devolve o slug).
// Recebe o cliente do Supabase.
// Devolve um Map de slug para id, ou um erro.
async function buscarIdsDasCategorias(supabase) {
  const { data, error } = await supabase.from('categorias').select('id, slug')

  if (error) {
    return { ids: null, erro: mensagemDoErro(error) }
  }

  const ids = new Map()

  for (const categoria of data || []) {
    ids.set(categoria.slug, categoria.id)
  }

  return { ids, erro: '' }
}

// Apaga um anúncio que ficou pela metade (o texto original não entrou).
// Recebe o cliente e o id.
// Não devolve valor. Se não apagar, o erro de cima já explica o que fazer.
async function apagarAnuncioIncompleto(supabase, anuncioId) {
  await supabase.from('anuncios').delete().eq('id', anuncioId)
}

// Grava um anúncio pendente, o texto original e, quando existir, o alerta.
// Recebe o cliente, a linha pronta, o texto, o alerta e o título (para o resumo).
// Devolve { anuncio } ou { erro }. Se o banco recusar o alerta, o anúncio continua.
async function gravarUmAnuncio(supabase, linha, textoOriginal, alerta, resumo) {
  const { data, error } = await supabase
    .from('anuncios')
    .insert(linha)
    .select('id, titulo, bairro')
    .single()

  if (error || !data?.id) {
    return { anuncio: null, erro: mensagemDoErro(error), alertaRecusado: false }
  }

  const { error: erroTexto } = await supabase.from('anuncio_texto_original').insert({
    anuncio_id: data.id,
    texto_original: textoOriginal,
  })

  if (erroTexto) {
    await apagarAnuncioIncompleto(supabase, data.id)
    return { anuncio: null, erro: mensagemDoErro(erroTexto), alertaRecusado: false }
  }

  let alertaRecusado = false

  if (alerta) {
    const { error: erroAlerta } = await supabase.from('anuncio_alerta_ia').insert({
      anuncio_id: data.id,
      alerta,
    })

    if (erroAlerta && !bancoRecusouAlerta(erroAlerta)) {
      return {
        anuncio: { ...resumo, id: data.id },
        erro: 'O anúncio foi enviado, mas o aviso para a moderação não ficou salvo. Confira em Meus anúncios.',
        alertaRecusado: false,
      }
    }

    alertaRecusado = Boolean(erroAlerta)
  }

  return {
    anuncio: { ...resumo, id: data.id },
    erro: '',
    alertaRecusado,
  }
}

// Cria os anúncios que a pessoa confirmou. Todos nascem com status pendente.
// Recebe os rascunhos da revisão, a origem ("colado" ou "importado") e o texto da entrada.
// Devolve { anuncios, erro }. anuncios traz id, título, categoria, preço e bairro para a confirmação.
// O texto de cada anúncio vai em anuncio_texto_original. O alerta vai em anuncio_alerta_ia.
export async function criarAnuncios(rascunhos, { origem = 'colado', textoColado = '' } = {}) {
  if (!supabaseEstaConfigurado()) {
    return { anuncios: [], erro: 'O envio ainda não está ligado neste computador.' }
  }

  if (!rascunhos?.length) {
    return { anuncios: [], erro: 'Escolha pelo menos um anúncio para enviar.' }
  }

  const supabase = obterSupabase()
  const { data: sessao, error: erroSessao } = await supabase.auth.getUser()

  if (erroSessao || !sessao?.user?.id) {
    return { anuncios: [], erro: 'Entre na sua conta para publicar.' }
  }

  const { ids, erro: erroCategorias } = await buscarIdsDasCategorias(supabase)

  if (erroCategorias) {
    return { anuncios: [], erro: erroCategorias }
  }

  const grupos = idsDosGrupos(rascunhos)
  const gravados = []

  for (const rascunho of rascunhos) {
    const categoriaId = ids.get(rascunho.categoria)

    if (!categoriaId) {
      return {
        anuncios: gravados,
        erro: gravados.length
          ? 'Uma categoria não foi encontrada. Os anúncios já enviados estão em Meus anúncios.'
          : 'Não achamos essa categoria. Escolha outra e tente de novo.',
      }
    }

    const linha = montarLinhaAnuncio({
      rascunho,
      autorId: sessao.user.id,
      categoriaId,
      origem,
      grupoId: grupos.get(rascunho.grupo) || null,
    })
    const textoOriginal = textoOriginalParaGuardar(rascunho.textoOriginal, textoColado, linha.titulo)
    const alerta = alertaParaGuardar(rascunho.alerta)
    const resultado = await gravarUmAnuncio(supabase, linha, textoOriginal, alerta, {
      titulo: linha.titulo,
      bairro: linha.bairro,
      categoria: rascunho.categoria,
      precoTexto: rascunho.precoTexto,
      tipoPreco: linha.tipo_preco,
    })

    if (resultado.anuncio) {
      gravados.push(resultado.anuncio)

      // Sobe as fotos já otimizadas e liga ao anúncio novo (Etapa 9f).
      if (rascunho.fotos?.length) {
        const envio = await enviarFotos(resultado.anuncio.id, rascunho.fotos)

        if (envio.erro) {
          return { anuncios: gravados, erro: `O anúncio "${linha.titulo}" foi enviado, mas ${envio.erro.charAt(0).toLowerCase()}${envio.erro.slice(1)}` }
        }
      }
    }

    if (resultado.erro) {
      return { anuncios: gravados, erro: resultado.erro }
    }
  }

  return { anuncios: gravados, erro: '' }
}

// =============================================================================
// LEITURA DA VITRINE (etapa 6)
// O RLS deixa o visitante ver só anúncios "ativo". Mas a pessoa logada também
// enxerga os próprios pendentes, então a vitrine sempre pede status = 'ativo'.
// =============================================================================

export const ANUNCIOS_POR_PAGINA = 20

// As colunas que a vitrine e o detalhe usam. Nada de texto original, alerta da IA
// ou telefone da conta: esses ficam em tabelas que o visitante nem consegue ler.
// "categorias!inner" faz o filtro por categoria valer para a lista inteira.
// "perfis!anuncios_autor_id_fkey" diz qual ligação usar: anúncio e perfil também
// se ligam pelos favoritos, e sem esse nome o Supabase não sabe qual escolher.
const COLUNAS_DA_VITRINE = `
  id, autor_id, titulo, descricao, preco, tipo_preco, whatsapp, bairro, cidade, detalhes,
  origem, destaque_ate, criado_em,
  categorias!inner ( slug ),
  perfis!anuncios_autor_id_fkey ( nome, verificado, criado_em, foto ),
  anuncio_fotos ( id, caminho, ordem )
`

// Confere se o texto tem o formato de um id do banco (uuid).
// Recebe o id da rota.
// Devolve true ou false. Assim um link quebrado vira "não encontrado", não erro.
function pareceId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''))
}

// Aplica busca, categoria e bairro numa consulta que já foi começada.
// Recebe a consulta do Supabase e os filtros.
// Devolve a mesma consulta, com os filtros.
function aplicarFiltros(consulta, { busca = '', categoria = 'todos', bairro = '' }) {
  let resultado = consulta.eq('status', 'ativo')
  const texto = limparTextoDaBusca(busca)

  if (categoria && categoria !== 'todos') {
    resultado = resultado.eq('categorias.slug', categoria)
  }

  if (bairro) {
    resultado = resultado.eq('bairro', bairro)
  }

  if (texto) {
    // Procura na coluna busca_texto (título + descrição sem acento, migration 019).
    // O texto digitado também perde o acento: "fogao" acha "Fogão".
    resultado = resultado.ilike('busca_texto', `%${tirarAcentos(texto)}%`)
  }

  return resultado
}

// Busca uma página da lista "Perto de você" (sem os destaques, que têm o carrossel).
// Recebe { busca, categoria, bairro, ordem, pagina }. ordem: "recentes" ou "preco".
// pagina começa em 0 e traz 20 anúncios por vez.
// Devolve { anuncios, total, temMais, erro }.
// Monta a resposta de erro da vitrine, com o tipo do problema para a tela explicar.
// Também deixa o detalhe técnico no console (código e mensagem do banco, sem dados de ninguém).
// Recebe o erro do Supabase (ou da conexão).
// Devolve { anuncios, total, temMais, erro, tipoErro, codigoErro }.
function respostaDeErro(erro) {
  console.warn('[vitrine] o banco não respondeu:', erro?.code || '', erro?.message || erro)

  return {
    anuncios: [],
    total: 0,
    temMais: false,
    erro: 'Não foi possível carregar os anúncios.',
    tipoErro: tipoDoErro(erro),
    codigoErro: String(erro?.code || ''),
  }
}

export async function buscarAnuncios(filtros = {}) {
  if (!supabaseEstaConfigurado()) {
    return { ...respostaDeErro('O Supabase não está configurado.'), codigoErro: '' }
  }

  // Se a URL estiver num formato errado, o cliente nem é criado e lança um erro.
  // O try/catch transforma isso numa resposta, para a tela não ficar carregando para sempre.
  try {
    return await consultarAnuncios(filtros)
  } catch (erro) {
    return respostaDeErro(erro)
  }
}

// A consulta da lista, separada para o buscarAnuncios cuidar dos erros.
// Recebe os mesmos filtros do buscarAnuncios.
// Devolve { anuncios, total, temMais, erro }.
async function consultarAnuncios({ busca = '', categoria = 'todos', bairro = '', ordem = 'recentes', pagina = 0 }) {

  const supabase = obterSupabase()
  const inicio = pagina * ANUNCIOS_POR_PAGINA
  const agora = new Date().toISOString()

  let consulta = supabase.from('anuncios').select(COLUNAS_DA_VITRINE, { count: 'exact' })
  consulta = aplicarFiltros(consulta, { busca, categoria, bairro })
  consulta = consulta.or(`destaque_ate.is.null,destaque_ate.lte.${agora}`)

  if (ordem === 'preco') {
    consulta = consulta.order('preco', { ascending: true, nullsFirst: false })
  }

  consulta = consulta
    .order('criado_em', { ascending: false })
    .range(inicio, inicio + ANUNCIOS_POR_PAGINA - 1)

  const { data, count, error } = await consulta

  // PGRST103 = pediu uma página depois da última (por exemplo, a lista encolheu
  // enquanto a pessoa via). Não é erro: só não tem mais nada para mostrar.
  if (error?.code === 'PGRST103') {
    return { anuncios: [], total: count ?? 0, temMais: false, erro: '' }
  }

  if (error) {
    return respostaDeErro(error)
  }

  const anuncios = (data || []).map((linha) => converterAnuncio(linha, new Date(), baseDasFotos()))
  const total = count ?? anuncios.length

  return { anuncios, total, temMais: inicio + anuncios.length < total, erro: '' }
}

// Busca os anúncios com destaque pago ainda valendo, para o carrossel.
// Recebe { busca, categoria, bairro }, os mesmos filtros da lista.
// Devolve { anuncios, erro }. Só entram os que têm foto, como no Figma.
export async function buscarDestaques({ busca = '', categoria = 'todos', bairro = '' } = {}) {
  if (!supabaseEstaConfigurado()) {
    return { anuncios: [], erro: '' }
  }

  let data = null
  let error = null

  try {
    let consulta = obterSupabase().from('anuncios').select(COLUNAS_DA_VITRINE)
    consulta = aplicarFiltros(consulta, { busca, categoria, bairro })
    const resposta = await consulta
      .gt('destaque_ate', new Date().toISOString())
      .order('destaque_ate', { ascending: false })
      .limit(10)
    data = resposta.data
    error = resposta.error
  } catch (erro) {
    error = erro
  }

  if (error) {
    return { anuncios: [], erro: 'Não foi possível carregar os destaques.' }
  }

  const anuncios = (data || [])
    .map((linha) => converterAnuncio(linha, new Date(), baseDasFotos()))
    .filter((anuncio) => anuncio.fotos.length > 0)

  return { anuncios, erro: '' }
}

// Busca um anúncio para a tela de Detalhe.
// Recebe o id da rota.
// Devolve { anuncio, erro }. anuncio é null quando não existe ou não está no ar.
// O dono ainda vê o próprio anúncio pendente (o RLS deixa).
export async function buscarAnuncio(id) {
  if (!pareceId(id)) {
    return { anuncio: null, erro: '' }
  }

  if (!supabaseEstaConfigurado()) {
    return { anuncio: null, erro: 'O app ainda não está ligado ao banco.', tipoErro: 'configuracao', codigoErro: '' }
  }

  let data = null
  let error = null

  try {
    const resposta = await obterSupabase().from('anuncios').select(COLUNAS_DA_VITRINE).eq('id', id).maybeSingle()
    data = resposta.data
    error = resposta.error
  } catch (erro) {
    error = erro
  }

  if (error) {
    const tipo = tipoDoErro(error)
    return { anuncio: null, erro: 'Não foi possível carregar o anúncio.', tipoErro: tipo, codigoErro: String(error?.code || '') }
  }

  return { anuncio: data ? converterAnuncio(data, new Date(), baseDasFotos()) : null, erro: '' }
}

// Busca anúncios parecidos com o que a pessoa está vendo (para o fim do Detalhe).
// Primeiro pega os da mesma categoria e do mesmo bairro; se faltar, completa com
// a mesma categoria de outros bairros. Nunca traz o próprio anúncio.
// Recebe o anúncio aberto e quantos quer (padrão 4).
// Devolve { anuncios, erro }. Se falhar, a tela só esconde a seção (não é crítico).
export async function buscarSemelhantes(anuncio, limite = 4) {
  if (!anuncio || !pareceId(anuncio.id) || !supabaseEstaConfigurado()) {
    return { anuncios: [], erro: '' }
  }

  try {
    const supabase = obterSupabase()
    const agora = new Date().toISOString()

    // Uma consulta: mesma categoria, no ar, sem o anúncio atual, mais novos primeiro.
    // Pede o dobro do limite para sobrar material depois de ordenar por bairro.
    let consulta = supabase.from('anuncios').select(COLUNAS_DA_VITRINE)
    consulta = aplicarFiltros(consulta, { categoria: anuncio.categoria })
    consulta = consulta
      .neq('id', anuncio.id)
      .or(`destaque_ate.is.null,destaque_ate.lte.${agora}`)
      .order('criado_em', { ascending: false })
      .limit(limite * 4)

    const { data, error } = await consulta

    if (error) {
      return { anuncios: [], erro: 'Não foi possível carregar anúncios parecidos.' }
    }

    const convertidos = (data || []).map((linha) => converterAnuncio(linha, new Date(), baseDasFotos()))
    return { anuncios: ordenarSemelhantes(convertidos, anuncio.bairro).slice(0, limite), erro: '' }
  } catch {
    return { anuncios: [], erro: 'Não foi possível carregar anúncios parecidos.' }
  }
}

// Lista os bairros que têm anúncio no ar, para o painel "Onde buscar".
// Não recebe argumentos.
// Devolve { bairros, erro }, sem repetir e em ordem alfabética.
export async function listarBairros() {
  if (!supabaseEstaConfigurado()) {
    return { bairros: [], erro: '' }
  }

  const { data, error } = await obterSupabase()
    .from('anuncios')
    .select('bairro')
    .eq('status', 'ativo')
    .limit(1000)

  if (error) {
    return { bairros: [], erro: 'Não foi possível carregar os bairros.' }
  }

  const nomes = (data || []).map((linha) => linha.bairro).filter(Boolean)
  return { bairros: [...new Set(nomes)].sort((a, b) => a.localeCompare(b, 'pt-BR')), erro: '' }
}

// Busca alguns anúncios pelo id (os salvos do Perfil). Só os que estão no ar.
// Recebe a lista de ids.
// Devolve { anuncios, erro }, na mesma ordem dos ids.
export async function buscarAnunciosPorIds(ids) {
  const validos = (ids || []).filter((id) => pareceId(id)).slice(0, 50)

  if (!validos.length || !supabaseEstaConfigurado()) {
    return { anuncios: [], erro: '' }
  }

  try {
    const { data, error } = await obterSupabase()
      .from('anuncios')
      .select(COLUNAS_DA_VITRINE)
      .eq('status', 'ativo')
      .in('id', validos)

    if (error) {
      return { anuncios: [], erro: 'Não foi possível carregar os salvos.' }
    }

    const porId = new Map((data || []).map((linha) => [linha.id, converterAnuncio(linha, new Date(), baseDasFotos())]))
    return { anuncios: validos.map((id) => porId.get(id)).filter(Boolean), erro: '' }
  } catch {
    return { anuncios: [], erro: 'Não foi possível carregar os salvos.' }
  }
}
