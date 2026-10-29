import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { tipoDoErro } from '../utils/erroDoBanco.js'

// =============================================================================
// SERVIÇO DO PAINEL DE IMPACTO (Etapa 11)
// Chama a função painel_de_impacto (migration 014). Só a equipe consegue: o banco confere.
// Ela devolve só números somados (LGPD).
// =============================================================================

// Busca os números do painel.
// Não recebe argumentos.
// Devolve { painel, erro }.
export async function buscarPainel() {
  if (!supabaseEstaConfigurado()) {
    return { painel: null, erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase().rpc('painel_de_impacto')

  if (error) {
    if (String(error.message || '').includes('Só a equipe')) {
      return { painel: null, erro: error.message }
    }

    return {
      painel: null,
      erro: tipoDoErro(error) === 'rede' ? 'Sem conexão. Verifique a internet e tente de novo.' : 'Não foi possível carregar o painel agora.',
    }
  }

  return { painel: data, erro: '' }
}

// Busca as séries dos gráficos (migration 016): números por dia e por mês.
// Recebe quantos dias olhar para trás (7 a 120; o banco corrige se vier fora).
// Devolve { series, erro }.
export async function buscarSeries(dias = 30) {
  if (!supabaseEstaConfigurado()) {
    return { series: null, erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase().rpc('painel_series', { p_dias: dias })

  if (error) {
    return {
      series: null,
      erro: tipoDoErro(error) === 'rede' ? 'Sem conexão. Verifique a internet e tente de novo.' : 'Não foi possível carregar os gráficos agora.',
    }
  }

  return { series: data, erro: '' }
}
