// =============================================================================
// EDGE FUNCTION: classificar-anuncio
// Recebe o texto bagunçado (colado ou .txt do WhatsApp) e devolve rascunhos
// de anúncio para a tela de Revisão. NÃO grava nada no banco (RN05):
// quem publica é a pessoa, depois de revisar.
//
// Como o front chama (src/services/ia.js):
//   const { data, error } = await supabase.functions.invoke('classificar-anuncio', {
//     body: { texto },                        // a conversa inteira
//     body: { texto, forcar_anuncio: true },  // uma mensagem que a pessoa marcou como "É anúncio"
//     body: { texto, modo: 'convites' },      // SÓ moderador: cada item volta com quem postou no grupo
//   })                                        // (nome_no_grupo e telefone_do_autor), para os convites
//
// Secrets (Supabase → Edge Functions → Secrets). NUNCA no código nem no .env do front:
//   LLM_API_KEY   chave da IA. Sem ela, a função usa só o motor local (plano B).
//   LLM_MODEL     opcional. Padrão: openai/gpt-oss-120b (o llama-3.3-70b-versatile foi desligado pela Groq)
//   LLM_BASE_URL  opcional. Padrão: https://api.groq.com/openai/v1
//   LIMITE_IA_POR_DIA  opcional. Padrão: 10 análises com IA por morador por dia (D17).
//                      Passou do limite, a função usa o motor local: a pessoa continua publicando.
// SUPABASE_URL e SUPABASE_ANON_KEY o Supabase já coloca sozinho.
// =============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2'
import { processarTexto, LIMITE_DE_CARACTERES } from './processar.ts'
import { MODELO_PADRAO, URL_BASE_PADRAO, type ConfigIA } from './chamar-ia.ts'

// Cabeçalhos para o navegador poder chamar a função (CORS)
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Responde em JSON, sempre com os cabeçalhos de CORS.
function responder(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' },
  })
}

// Monta a configuração da IA a partir dos secrets. Sem chave = null (só motor local).
function lerConfigIA(): ConfigIA | null {
  const chave = Deno.env.get('LLM_API_KEY')
  if (!chave) return null
  return {
    chave,
    modelo: Deno.env.get('LLM_MODEL') || MODELO_PADRAO,
    urlBase: Deno.env.get('LLM_BASE_URL') || URL_BASE_PADRAO,
  }
}

// Lê o limite diário de análises com IA (D17). Valor inválido ou vazio = 10.
function lerLimiteDiario(): number {
  const valor = Number(Deno.env.get('LIMITE_IA_POR_DIA'))
  return Number.isInteger(valor) && valor > 0 ? valor : 10
}

Deno.serve(async (pedido: Request) => {
  // O navegador pergunta antes se pode chamar (pré-voo do CORS)
  if (pedido.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (pedido.method !== 'POST') return responder({ erro: 'Use POST.' }, 405)

  // 1. Só quem está logado (doc 05). A chave anon sozinha não basta: precisa de um usuário.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: pedido.headers.get('Authorization') ?? '' } },
  })
  const { data: sessao } = await supabase.auth.getUser()
  const usuario = sessao?.user
  if (!usuario) return responder({ erro: 'Entre na sua conta para publicar.' }, 401)

  // 2. Lê e confere a entrada
  let corpo: { texto?: unknown; forcar_anuncio?: unknown; modo?: unknown }
  try {
    corpo = await pedido.json()
  } catch {
    return responder({ erro: 'Pedido inválido.' }, 400)
  }
  const texto = typeof corpo?.texto === 'string' ? corpo.texto : ''
  if (texto.trim().length < 5) return responder({ erro: 'Cole pelo menos uma mensagem.' }, 400)
  if (texto.length > LIMITE_DE_CARACTERES) {
    return responder({ erro: `O texto passou de ${LIMITE_DE_CARACTERES.toLocaleString('pt-BR')} caracteres. Mande em partes menores.` }, 413)
  }

  // 2b. O papel de quem chamou vem do banco (perfis_privados), não do que o front disser.
  const { data: privado } = await supabase.from('perfis_privados').select('papel').eq('id', usuario.id).maybeSingle()
  const papel = privado?.papel ?? 'morador'

  // Modo convites: só a equipe do ISAC recebe o nome de quem postou no grupo.
  const modoConvites = corpo.modo === 'convites'
  if (modoConvites && papel !== 'moderador') {
    return responder({ erro: 'Só a equipe do ISAC importa conversas para convites.' }, 403)
  }

  // 2c. Limite justo da IA grátis (D17). Moderação e comércio verificado não têm limite.
  //     Passou do limite: configIA = null, e o motor local monta os cards (nada trava).
  //     Se a contagem falhar (ex.: migration 007 ainda não rodou), a IA segue liberada.
  let configIA = lerConfigIA()
  const limiteDiario = lerLimiteDiario()
  let limiteAtingido = false
  if (configIA && papel !== 'moderador' && papel !== 'comercio') {
    const { data: usadasHoje, error: erroContagem } = await supabase.rpc('contar_uso_ia')
    if (!erroContagem && typeof usadasHoje === 'number' && usadasHoje > limiteDiario) {
      limiteAtingido = true
      configIA = null
    }
  }

  // 3. Anúncios da pessoa nos últimos 30 dias, para achar repetidos (doc 05, passo 6).
  //    Usa o token da própria pessoa: o RLS só deixa ver os dela.
  const trintaDiasAtras = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const { data: recentes } = await supabase
    .from('anuncios')
    .select('id, titulo, preco, whatsapp')
    .eq('autor_id', usuario.id)
    .gte('criado_em', trintaDiasAtras)
    .limit(200)

  // 4. Processa (separar → pré-filtro → IA → validar → repetidos)
  try {
    const resultado = await processarTexto(texto, configIA, recentes ?? [], {
      forcarAnuncio: corpo.forcar_anuncio === true, // só o valor true liga o modo; qualquer outra coisa é false
      incluirAutor: modoConvites,
    })
    // limite_ia: a tela avisa "você já usou as N análises com IA de hoje"
    // Sem chave da IA nos secrets: avisa com um código (a tela mostra "chave não configurada")
    const motivo = resultado.motivo_local ?? (!lerConfigIA() && resultado.fonte === 'local' ? 'sem_chave' : null)
    return responder({ ...resultado, motivo_local: motivo, limite_ia: { atingido: limiteAtingido, por_dia: limiteDiario } })
  } catch (erro) {
    // Só a mensagem do erro no log, nunca o texto da pessoa (LGPD)
    console.error('Falha ao processar:', (erro as Error).message)
    return responder({ erro: 'Não conseguimos analisar agora. Tente de novo em instantes.' }, 500)
  }
})
