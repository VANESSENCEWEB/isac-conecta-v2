// =============================================================================
// EDGE FUNCTION: senha-provisoria
// A pessoa perdeu a senha E o código de recuperação, e falou com o ISAC pelo WhatsApp.
// Quem da equipe está logado gera uma senha provisória para ela em Usuários.
//
// Como o front chama (parte 3, src/services/):
//   const { data, error } = await supabase.functions.invoke('senha-provisoria', {
//     body: { perfil_id },
//   })
//   // data = { ok: true, nome: 'Maria', senha: 'K7QM4TXD9H' }  → mostrar UMA vez para a equipe copiar
//
// Segurança:
//   • precisa de login: o token de quem pediu vai junto e o BANCO confere se é da equipe
//     (migration 020, autorizar_senha_provisoria). O front não decide isso;
//   • a chave service_role vive SÓ aqui (secret do Supabase): nunca no front, nunca no .env do site;
//   • a senha não vai para log e a resposta não fica guardada em cache.
// =============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2'
import { criarSenhaProvisoria, type Banco } from './processar.ts'

// Cabeçalhos para o navegador poder chamar a função (CORS).
// Cache-Control: a resposta tem a senha, então ninguém pode guardar uma cópia.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Responde em JSON, sempre com CORS e sem cache.
function responder(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

// Monta o "banco" de verdade.
// Recebe o cabeçalho Authorization de quem pediu (o login da equipe).
// Devolve as três ações do passo a passo: autorizar (com o login de quem pediu),
// trocar a senha e registrar (as duas com a chave service_role).
function criarBanco(autorizacaoDoPedido: string): Banco {
  const url = Deno.env.get('SUPABASE_URL')!

  // Com o login de quem pediu: o banco enxerga auth.uid() e confere se é da equipe.
  const comoQuemPediu = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: autorizacaoDoPedido } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Com a chave de servidor: só para trocar a senha e registrar.
  const comoServidor = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  return {
    async autorizar(perfilId) {
      const { data, error } = await comoQuemPediu.rpc('autorizar_senha_provisoria', { p_perfil: perfilId })

      if (error) {
        return { ok: false, mensagem: String(error.message || '') }
      }

      return { ok: true, nome: String(data?.nome ?? ''), moderador: String(data?.moderador ?? '') }
    },

    async trocarSenha(perfilId, senha) {
      const { error } = await comoServidor.auth.admin.updateUserById(perfilId, { password: senha })
      return !error
    },

    async registrar(perfilId, moderador) {
      const { error } = await comoServidor.rpc('registrar_senha_provisoria', {
        p_perfil: perfilId,
        p_moderador: moderador,
      })
      return !error
    },
  }
}

Deno.serve(async (pedido: Request) => {
  // O navegador pergunta antes se pode chamar (pré-voo do CORS)
  if (pedido.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (pedido.method !== 'POST') return responder({ erro: 'Use POST.' }, 405)

  // Só quem está logado. A chave anon sozinha não basta.
  const autorizacao = pedido.headers.get('Authorization') ?? ''
  const conferir = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: autorizacao } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data: sessao } = await conferir.auth.getUser()
  if (!sessao?.user) return responder({ erro: 'Entre na sua conta da equipe para gerar a senha.' }, 401)

  let corpo: unknown
  try {
    corpo = await pedido.json()
  } catch {
    return responder({ erro: 'Pedido inválido.' }, 400)
  }

  try {
    const resultado = await criarSenhaProvisoria(corpo, criarBanco(autorizacao))
    return responder(resultado.corpo, resultado.status)
  } catch {
    // Sem detalhe técnico para a pessoa e sem dados pessoais no log.
    return responder({ erro: 'Não deu para gerar a senha agora. Tente de novo em instantes.' }, 500)
  }
})
