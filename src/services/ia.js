import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'

// =============================================================================
// SERVIÇO DA IA
// Manda o texto (colado ou o .txt do WhatsApp) para a Edge Function
// classificar-anuncio e devolve os rascunhos para a tela Processando/Revisão.
// A chave da IA NÃO passa por aqui: ela fica só no servidor (secret do Supabase).
// Formato da resposta: supabase/GUIA-IA.md
// =============================================================================

export const LIMITE_DE_CARACTERES = 8000 // o mesmo limite da função (doc 05)

// Lê a mensagem de erro que a função mandou (ex.: "Entre na sua conta para publicar.").
// Recebe o erro do supabase.functions.invoke.
// Devolve a frase da função, ou uma frase geral. Nunca mostra detalhe técnico.
async function mensagemDoErro(erro) {
  const status = erro?.context?.status // número da resposta: 401, 404, 500...

  try {
    const corpo = await erro?.context?.clone?.().json?.()
    if (typeof corpo?.erro === 'string') {
      return corpo.erro
    }
  } catch {
    // a resposta não era JSON: usa a frase geral abaixo
  }

  // A porta do Supabase barrou antes da função: falta entrar com telefone e senha
  if (status === 401) {
    return 'Entre com seu telefone e senha para usar a IA. (O "Perfil de teste" não vale aqui.)'
  }

  // A função não está publicada neste projeto do Supabase
  if (status === 404) {
    return 'A IA ainda não foi publicada no Supabase. Rode: npx supabase functions deploy classificar-anuncio'
  }

  if (String(erro?.message || '').toLowerCase().includes('fetch')) {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  return 'Não conseguimos analisar agora. Tente de novo em instantes.'
}

// Manda o texto para a IA.
// Recebe:
//   texto          → do jeito que a pessoa colou ou importou
//   forcarAnuncio  → true quando a pessoa marcou uma mensagem ignorada como "É anúncio"
//                    (a função trata o texto inteiro como UM anúncio)
// Devolve { resultado, erro }: resultado é a resposta da função (ou null);
// erro é uma frase simples para a tela (ou '').
export async function classificarTexto(texto, { forcarAnuncio = false } = {}) {
  const limpo = String(texto || '').trim()

  if (limpo.length < 5) {
    return { resultado: null, erro: 'Cole pelo menos uma mensagem.' }
  }

  if (limpo.length > LIMITE_DE_CARACTERES) {
    return { resultado: null, erro: 'O texto ficou grande demais. Mande em partes menores.' }
  }

  if (!supabaseEstaConfigurado()) {
    return { resultado: null, erro: 'A IA ainda não está ligada neste computador.' }
  }

  const { data, error } = await obterSupabase().functions.invoke('classificar-anuncio', {
    body: forcarAnuncio ? { texto: limpo, forcar_anuncio: true } : { texto: limpo },
  })

  if (error) {
    return { resultado: null, erro: await mensagemDoErro(error) }
  }

  return { resultado: data, erro: '' }
}

// Manda a conversa do grupo para a IA no modo convites (D15). Só a equipe do ISAC usa:
// a função confere no banco e devolve erro 403 para quem não é moderador.
// Cada item volta com nome_no_grupo e telefone_do_autor (o nome nunca vai para a IA).
// Recebe um pedaço da conversa (até 8.000 letras).
// Devolve { resultado, erro }, igual a classificarTexto.
export async function classificarConvites(texto) {
  const limpo = String(texto || '').trim()

  if (limpo.length < 5) {
    return { resultado: null, erro: 'Cole a conversa do grupo.' }
  }

  if (limpo.length > LIMITE_DE_CARACTERES) {
    return { resultado: null, erro: 'Esta parte ficou grande demais. Tente de novo.' }
  }

  if (!supabaseEstaConfigurado()) {
    return { resultado: null, erro: 'A IA ainda não está ligada neste computador.' }
  }

  const { data, error } = await obterSupabase().functions.invoke('classificar-anuncio', {
    body: { texto: limpo, modo: 'convites' },
  })

  if (error) {
    return { resultado: null, erro: await mensagemDoErro(error) }
  }

  return { resultado: data, erro: '' }
}
