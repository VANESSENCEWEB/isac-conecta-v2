// =============================================================================
// EXPLICAR O ERRO DO BANCO
// Quando a vitrine não carrega, a tela diz a causa provável em vez de um
// "verifique sua internet" genérico. Função pura: recebe o erro e devolve o texto.
// Não mostra SQL, chaves nem dados de ninguém: só o tipo do problema e o que fazer.
// =============================================================================

// Os tipos de problema que a tela sabe explicar.
export const EXPLICACOES = {
  configuracao: {
    titulo: 'O site não está ligado ao banco',
    texto: 'Faltam as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY. No Vercel: Settings → Environment Variables. Depois, faça um Redeploy.',
  },
  url: {
    titulo: 'O endereço do Supabase está errado',
    texto: 'A VITE_SUPABASE_URL tem que ser só https://xxxx.supabase.co, sem /rest/v1 e sem barra no fim. Corrija no Vercel e faça um Redeploy.',
  },
  chave: {
    titulo: 'A chave do Supabase não foi aceita',
    texto: 'Confira se a VITE_SUPABASE_ANON_KEY é a chave anon (ou publishable) do mesmo projeto da URL. Depois de corrigir no Vercel, faça um Redeploy.',
  },
  tabelas: {
    titulo: 'O banco ainda não está montado',
    texto: 'As tabelas não foram encontradas. No Supabase, rode as migrations na ordem e depois o seed.sql (passo a passo em supabase/GUIA-BANCO.md).',
  },
  desatualizado: {
    titulo: 'O banco está numa versão antiga',
    texto: 'Falta alguma migration nova. Rode no Supabase as que ainda não rodou, na ordem, e tente de novo.',
  },
  permissao: {
    titulo: 'O banco não deixou ler os anúncios',
    texto: 'As regras de acesso (RLS) recusaram a leitura. Rode de novo a migration 003_rls.sql no Supabase.',
  },
  rede: {
    titulo: 'Sem conexão com o banco',
    texto: 'Verifique a internet. Se ela estiver boa, confira se a VITE_SUPABASE_URL está certa (https://….supabase.co) e se o projeto do Supabase não está pausado.',
  },
  desconhecido: {
    titulo: 'Não foi possível carregar',
    texto: 'O banco respondeu com um erro. Tente de novo em alguns minutos.',
  },
}

// Descobre o tipo do problema a partir do erro do Supabase.
// Recebe o erro ({ message, code }) ou um texto.
// Devolve uma das chaves de EXPLICACOES.
export function tipoDoErro(erro) {
  const codigo = String(erro?.code || '')
  const texto = String(erro?.message || erro || '').toLowerCase()

  if (texto.includes('não está configurado') || texto.includes('nao esta configurado')) {
    return 'configuracao'
  }

  if (codigo === 'PGRST125' || texto.includes('invalid path')) {
    return 'url'
  }

  if (texto.includes('invalid api key') || texto.includes('no api key') || texto.includes('jwt') || codigo === 'PGRST301') {
    return 'chave'
  }

  if (codigo === '42P01' || codigo === 'PGRST205' || texto.includes('could not find the table') || texto.includes('does not exist')) {
    return 'tabelas'
  }

  if (codigo === 'PGRST200' || codigo === '42703' || codigo === 'PGRST202' || texto.includes('could not find a relationship') || texto.includes('column')) {
    return 'desatualizado'
  }

  if (codigo === '42501' || texto.includes('permission denied')) {
    return 'permissao'
  }

  if (texto.includes('failed to fetch') || texto.includes('load failed') || texto.includes('network') || texto.includes('fetch')) {
    return 'rede'
  }

  return 'desconhecido'
}
