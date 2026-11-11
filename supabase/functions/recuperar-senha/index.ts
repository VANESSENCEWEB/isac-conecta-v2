// =============================================================================
// EDGE FUNCTION: recuperar-senha
// A pessoa esqueceu a senha. Ela informa telefone + código de recuperação + senha nova.
// A função confere o código no banco (migration 018) e troca a senha.
//
// Como o front chama (próxima etapa, src/services/auth.js):
//   const { data, error } = await supabase.functions.invoke('recuperar-senha', {
//     body: { telefone, codigo, senha },
//   })
//   // data = { ok: true, codigo_novo: 'XXXX-XXXX-XXXX' }  → mostrar o código novo para anotar
//
// Quem chama NÃO está logado (esqueceu a senha). A chave anon basta para chegar aqui;
// a proteção é o código de 12 caracteres, com bloqueio de 30 min depois de 5 erros.
//
// Secrets: o Supabase já coloca SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY sozinho nas
// Edge Functions. A service_role vive SÓ aqui: nunca no front, nunca no .env do site.
// =============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2'
import { recuperarSenha, type Banco } from './processar.ts'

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

// Monta o "banco" de verdade, com a chave service_role.
// Não recebe nada. Devolve as três ações que o passo a passo precisa.
function criarBanco(): Banco {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  return {
    async conferirCodigo(telefone, codigo) {
      const { data, error } = await supabase.rpc('conferir_codigo_recuperacao', {
        p_telefone: telefone,
        p_codigo: codigo,
      })

      if (error) {
        // O banco avisa "Muitas tentativas…" quando a conta está bloqueada.
        return { perfilId: null, bloqueada: String(error.message).includes('Muitas tentativas') }
      }

      return { perfilId: typeof data === 'string' ? data : null, bloqueada: false }
    },

    async trocarSenha(perfilId, senha) {
      const { error } = await supabase.auth.admin.updateUserById(perfilId, { password: senha })
      return !error
    },

    async renovarCodigo(perfilId) {
      const { data, error } = await supabase.rpc('renovar_codigo_recuperacao', { p_perfil: perfilId })
      return !error && typeof data === 'string' ? data : null
    },
  }
}

Deno.serve(async (pedido: Request) => {
  // O navegador pergunta antes se pode chamar (pré-voo do CORS)
  if (pedido.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (pedido.method !== 'POST') return responder({ erro: 'Use POST.' }, 405)

  let corpo: unknown
  try {
    corpo = await pedido.json()
  } catch {
    return responder({ erro: 'Pedido inválido.' }, 400)
  }

  try {
    const resultado = await recuperarSenha(corpo, criarBanco())
    return responder(resultado.corpo, resultado.status)
  } catch {
    // Sem detalhe técnico para a pessoa e sem dados pessoais no log.
    return responder({ erro: 'Não deu para recuperar a senha agora. Tente de novo em instantes.' }, 500)
  }
})
