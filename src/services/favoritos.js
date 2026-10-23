import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'

// =============================================================================
// SERVIÇO DOS FAVORITOS (o coração dos cards)
// Só a pessoa logada salva. O RLS garante que cada um só lê, cria e apaga
// os próprios favoritos (supabase/migrations/003_rls.sql, seção dos favoritos).
// =============================================================================

// Pega o id de quem está logado.
// Recebe o cliente do Supabase.
// Devolve o id, ou null para visitante.
async function idDaPessoa(supabase) {
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

// Lista os anúncios que a pessoa salvou.
// Não recebe argumentos.
// Devolve { ids, erro }. ids é uma lista de ids de anúncio.
export async function listarFavoritos() {
  if (!supabaseEstaConfigurado()) {
    return { ids: [], erro: '' }
  }

  const supabase = obterSupabase()
  const pessoaId = await idDaPessoa(supabase)

  if (!pessoaId) {
    return { ids: [], erro: '' }
  }

  const { data, error } = await supabase.from('favoritos').select('anuncio_id')

  if (error) {
    return { ids: [], erro: 'Não foi possível carregar os salvos.' }
  }

  return { ids: (data || []).map((linha) => linha.anuncio_id), erro: '' }
}

// Salva um anúncio.
// Recebe o id do anúncio.
// Devolve { erro }, vazio quando deu certo. Salvar duas vezes não é erro.
export async function salvarFavorito(anuncioId) {
  const supabase = obterSupabase()
  const pessoaId = await idDaPessoa(supabase)

  if (!pessoaId) {
    return { erro: 'Entre na sua conta para salvar.' }
  }

  const { error } = await supabase
    .from('favoritos')
    .upsert({ perfil_id: pessoaId, anuncio_id: anuncioId }, { onConflict: 'perfil_id,anuncio_id', ignoreDuplicates: true })

  return { erro: error ? 'Não foi possível salvar agora.' : '' }
}

// Tira um anúncio dos salvos.
// Recebe o id do anúncio.
// Devolve { erro }, vazio quando deu certo.
export async function removerFavorito(anuncioId) {
  const supabase = obterSupabase()
  const pessoaId = await idDaPessoa(supabase)

  if (!pessoaId) {
    return { erro: 'Entre na sua conta para salvar.' }
  }

  const { error } = await supabase
    .from('favoritos')
    .delete()
    .eq('perfil_id', pessoaId)
    .eq('anuncio_id', anuncioId)

  return { erro: error ? 'Não foi possível remover agora.' : '' }
}
