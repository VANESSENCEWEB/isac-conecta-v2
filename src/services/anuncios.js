import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import {
  alertaParaGuardar,
  idsDosGrupos,
  montarLinhaAnuncio,
  textoOriginalParaGuardar,
} from '../utils/rascunhoAnuncio.js'

// =============================================================================
// SERVIÇO DOS ANÚNCIOS
// Quem publica é a pessoa, depois de revisar (RN05). A IA não grava nada.
// Esta etapa só cria. A busca da vitrine entra na etapa 6.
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

  if (texto.includes('categoria')) {
    return 'Escolha uma categoria.'
  }

  if (texto.includes('suspens')) {
    return 'Sua conta está suspensa e não pode publicar agora.'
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
    }

    if (resultado.erro) {
      return { anuncios: gravados, erro: resultado.erro }
    }
  }

  return { anuncios: gravados, erro: '' }
}
