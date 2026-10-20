import { createClient } from '@supabase/supabase-js'

// Guarda o cliente depois da primeira conexão, para não criar outro igual.
let clienteCriado = null

// Lê uma variável do arquivo .env. O Vite só enxerga as que começam com VITE_.
// Recebe o nome da variável, por exemplo "VITE_SUPABASE_URL".
// Devolve o texto sem espaços, ou vazio se você ainda não colou o valor.
// O nome precisa ser lido escrito no código. import.meta.env[nome] volta vazio,
// mesmo com o .env preenchido.
function lerVariavelDeAmbiente(nome) {
  let valor = ''

  if (nome === 'VITE_SUPABASE_URL') {
    valor = import.meta.env.VITE_SUPABASE_URL
  }

  if (nome === 'VITE_SUPABASE_ANON_KEY') {
    valor = import.meta.env.VITE_SUPABASE_ANON_KEY
  }

  if (typeof valor !== 'string') {
    return ''
  }

  return valor.trim()
}

// Diz se a URL e a chave anon já estão no .env.
// Não recebe argumentos.
// Devolve true quando as duas estão preenchidas, e false enquanto o cadastro não termina.
// Não mostra os valores. A chave service_role nunca entra aqui.
export function supabaseEstaConfigurado() {
  const url = lerVariavelDeAmbiente('VITE_SUPABASE_URL')
  const chaveAnon = lerVariavelDeAmbiente('VITE_SUPABASE_ANON_KEY')

  return url !== '' && chaveAnon !== ''
}

// Cria o cliente do Supabase usado pelo front-end.
// Não recebe argumentos: a URL e a chave pública (anon) vêm do .env.
// Devolve o cliente que os services vão usar nas próximas etapas.
// Se o .env ainda estiver vazio, explica onde colar os dados e não conecta.
function criarClienteSupabase() {
  const url = lerVariavelDeAmbiente('VITE_SUPABASE_URL')
  const chaveAnon = lerVariavelDeAmbiente('VITE_SUPABASE_ANON_KEY')

  if (!url || !chaveAnon) {
    throw new Error(
      'O Supabase ainda não está configurado. No painel, em Project Settings → API, copie a URL do projeto e a chave anon (pública) para o arquivo .env. Não cole a service_role. Depois reinicie o npm run dev.',
    )
  }

  return createClient(url, chaveAnon)
}

// Entrega o cliente pronto.
// Não recebe argumentos.
// Devolve o mesmo cliente em todas as chamadas.
// As telas não usam esta função: só os arquivos de src/services/.
export function obterSupabase() {
  if (!clienteCriado) {
    clienteCriado = criarClienteSupabase()
  }

  return clienteCriado
}
