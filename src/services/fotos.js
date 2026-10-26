import { obterSupabase } from '../lib/supabase.js'

// =============================================================================
// SERVIÇO DAS FOTOS (Etapa 9f)
// A foto já chega aqui otimizada (src/utils/otimizarFoto.js).
// 1. Sobe para o Storage, na pasta da própria pessoa: "<id da conta>/<id novo>.webp".
// 2. Grava o caminho em anuncio_fotos, ligando a foto ao anúncio.
// O banco confere tudo (migration 009): a pasta, o formato do caminho, o tamanho
// (1 MB) e o tipo (WebP ou JPEG). Foto de outro site não entra.
// =============================================================================

const BUCKET = 'anuncios'

// Pega o id de quem está logado.
// Recebe o cliente.
// Devolve o id, ou null.
async function idDaPessoa(supabase) {
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

// Envia as fotos de um anúncio, na ordem.
// Recebe o id do anúncio, a lista de fotos otimizadas ({ arquivo, tipo, extensao })
// e as posições livres (0 a 3) onde elas entram.
// Devolve { enviadas, erro }. Se uma foto falhar, as anteriores continuam.
export async function enviarFotos(anuncioId, fotos, posicoesLivres = [0, 1, 2, 3]) {
  const supabase = obterSupabase()
  const pessoaId = await idDaPessoa(supabase)

  if (!pessoaId) {
    return { enviadas: 0, erro: 'Entre na sua conta para enviar fotos.' }
  }

  let enviadas = 0

  for (const [indice, foto] of fotos.entries()) {
    const ordem = posicoesLivres[indice]

    if (ordem === undefined) {
      break // já tem 4 fotos
    }

    const caminho = `${pessoaId}/${crypto.randomUUID()}.${foto.extensao}`
    const envio = await supabase.storage.from(BUCKET).upload(caminho, foto.arquivo, {
      contentType: foto.tipo,
      upsert: false,
    })

    if (envio.error) {
      return { enviadas, erro: 'Uma foto não subiu. Tente de novo em Meus anúncios.' }
    }

    const { error } = await supabase.from('anuncio_fotos').insert({ anuncio_id: anuncioId, caminho, ordem })

    if (error) {
      // A foto subiu, mas não ficou ligada ao anúncio: apaga para não sobrar arquivo solto.
      await supabase.storage.from(BUCKET).remove([caminho])
      return { enviadas, erro: 'Uma foto não ficou salva no anúncio. Tente de novo.' }
    }

    enviadas += 1
  }

  return { enviadas, erro: '' }
}

// Tira uma foto do anúncio e apaga o arquivo do Storage.
// Recebe a foto ({ id, caminho }).
// Devolve { erro }. As fotos da demo ("/fotos/...") não estão no Storage: só o vínculo sai.
export async function removerFoto(foto) {
  const supabase = obterSupabase()
  const { data, error } = await supabase.from('anuncio_fotos').delete().eq('id', foto.id).select('id')

  if (error || !data?.length) {
    return { erro: 'Não foi possível tirar a foto agora.' }
  }

  if (!String(foto.caminho).startsWith('/')) {
    await supabase.storage.from(BUCKET).remove([foto.caminho])
  }

  return { erro: '' }
}

// Diz quais posições (0 a 3) ainda estão livres num anúncio.
// Recebe a lista de fotos que continuam ({ ordem }).
// Devolve as posições livres, em ordem.
export function posicoesLivres(fotosQueFicam) {
  const ocupadas = new Set(fotosQueFicam.map((foto) => foto.ordem))
  return [0, 1, 2, 3].filter((posicao) => !ocupadas.has(posicao))
}
