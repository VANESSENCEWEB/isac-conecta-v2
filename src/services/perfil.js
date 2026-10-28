import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { erroDoBairro, erroDoNome, formatarNome, regrasDaSenha } from '../utils/validarCadastro.js'

// =============================================================================
// SERVIÇO DO PERFIL
// A pessoa lê e muda só os próprios dados. O banco confere:
//   • perfis: o RLS deixa o dono mudar, e o gatilho proteger_perfil só aceita nome e bairro;
//   • perfis_privados (telefone e papel): só leitura para o dono;
//   • a senha é trocada pelo próprio login do Supabase (fica criptografada).
// =============================================================================

// Pega o id de quem está logado.
// Recebe o cliente.
// Devolve o id, ou null.
async function idDaPessoa(supabase) {
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

// Busca os dados da conta para o cartão do Perfil.
// Não recebe argumentos.
// Devolve { conta, erro }. conta: { nome, bairro, verificado, desde, telefone, papel, foto }.
export async function buscarMinhaConta() {
  if (!supabaseEstaConfigurado()) {
    return { conta: null, erro: 'O app ainda não está ligado ao banco.' }
  }

  const supabase = obterSupabase()
  const id = await idDaPessoa(supabase)

  if (!id) {
    return { conta: null, erro: 'Entre na sua conta.' }
  }

  const [publico, privado] = await Promise.all([
    supabase.from('perfis').select('nome, bairro, verificado, criado_em, foto').eq('id', id).maybeSingle(),
    supabase.from('perfis_privados').select('telefone, papel').eq('id', id).maybeSingle(),
  ])

  if (publico.error || privado.error || !publico.data) {
    return { conta: null, erro: 'Não foi possível carregar seus dados.' }
  }

  return {
    conta: {
      nome: publico.data.nome || '',
      bairro: publico.data.bairro || '',
      verificado: Boolean(publico.data.verificado),
      desde: publico.data.criado_em,
      telefone: privado.data?.telefone || '',
      papel: privado.data?.papel || 'morador',
      foto: publico.data.foto || '',
    },
    erro: '',
  }
}

// Salva o nome e o bairro.
// Recebe { nome, bairro }.
// Devolve { conta, erro }: conta traz o nome e o bairro como ficaram salvos.
export async function salvarMeusDados({ nome, bairro }) {
  const nomeFormatado = formatarNome(nome)
  const erro = erroDoNome(nomeFormatado) || erroDoBairro(bairro)

  if (erro) {
    return { conta: null, erro }
  }

  const supabase = obterSupabase()
  const id = await idDaPessoa(supabase)
  const { data, error } = await supabase
    .from('perfis')
    .update({ nome: nomeFormatado, bairro: String(bairro).trim().slice(0, 60) })
    .eq('id', id)
    .select('nome, bairro')

  if (error || !data?.length) {
    return { conta: null, erro: 'Não foi possível salvar agora. Tente de novo.' }
  }

  return { conta: data[0], erro: '' }
}

// Troca a senha da conta logada.
// Recebe a senha nova e a repetição.
// Devolve { erro }, vazio quando deu certo. A senha nunca vai para o console.
export async function trocarSenha(nova, repeticao) {
  if (!regrasDaSenha(nova).valida) {
    return { erro: 'A senha precisa ter 8 caracteres, uma letra e um número.' }
  }

  if (nova !== repeticao) {
    return { erro: 'As senhas não são iguais.' }
  }

  const { error } = await obterSupabase().auth.updateUser({ password: nova })

  if (error) {
    const texto = String(error.message || '').toLowerCase()

    if (texto.includes('different from the old')) {
      return { erro: 'A senha nova precisa ser diferente da atual.' }
    }

    return { erro: 'Não foi possível trocar a senha agora. Tente de novo.' }
  }

  return { erro: '' }
}

// -----------------------------------------------------------------------------
// FOTO DE PERFIL (migration 013)
// A foto já chega aqui quadrada e pequena (otimizarFoto com ladoMaximo 400).
// Fica em "avatares/<id da conta>/<id novo>.webp". O banco confere a pasta e o formato.
// -----------------------------------------------------------------------------
const PASTA_DOS_AVATARES = 'avatares'

// Troca a foto de perfil: sobe a nova, grava no perfil e apaga a antiga.
// Recebe a foto otimizada ({ arquivo, tipo, extensao }) e o caminho da foto antiga (ou vazio).
// Devolve { foto, erro }. foto = o caminho novo.
export async function trocarFotoDePerfil(foto, caminhoAntigo = '') {
  const supabase = obterSupabase()
  const id = await idDaPessoa(supabase)

  if (!id) {
    return { foto: '', erro: 'Entre na sua conta para trocar a foto.' }
  }

  const caminho = `${id}/${crypto.randomUUID()}.${foto.extensao}`
  const envio = await supabase.storage.from(PASTA_DOS_AVATARES).upload(caminho, foto.arquivo, {
    contentType: foto.tipo,
    upsert: false,
  })

  if (envio.error) {
    return { foto: '', erro: 'A foto não subiu. Tente de novo.' }
  }

  const { data, error } = await supabase.from('perfis').update({ foto: caminho }).eq('id', id).select('foto')

  if (error || !data?.length) {
    // A foto subiu, mas não ficou no perfil: apaga para não sobrar arquivo solto.
    await supabase.storage.from(PASTA_DOS_AVATARES).remove([caminho])
    return { foto: '', erro: 'Não foi possível salvar a foto no perfil. Tente de novo.' }
  }

  if (caminhoAntigo) {
    await supabase.storage.from(PASTA_DOS_AVATARES).remove([caminhoAntigo])
  }

  return { foto: caminho, erro: '' }
}

// Tira a foto de perfil (volta para as iniciais) e apaga o arquivo de verdade (LGPD).
// Recebe o caminho da foto atual.
// Devolve { erro }, vazio quando deu certo.
export async function removerMinhaFoto(caminho) {
  const supabase = obterSupabase()
  const id = await idDaPessoa(supabase)
  const { error } = await supabase.from('perfis').update({ foto: null }).eq('id', id)

  if (error) {
    return { erro: 'Não foi possível tirar a foto agora.' }
  }

  if (caminho) {
    await supabase.storage.from(PASTA_DOS_AVATARES).remove([caminho])
  }

  return { erro: '' }
}
