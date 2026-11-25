import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import {
  mensagemDoErroDaConfirmacao,
  mensagemDoErroDoCodigo,
  telefoneDoRemetente,
  telefoneEstaConfirmado,
} from '../utils/confirmarTelefone.js'

// =============================================================================
// SERVIÇO DA CONFIRMAÇÃO DO TELEFONE (D24, migration 017)
//   • buscarConfirmacaoDoTelefone: o telefone da conta já está confirmado?
//   • gerarCodigoDoTelefone: pede ao banco um código novo de 6 números.
//   • confirmarTelefoneDeAlguem: a equipe confere a mensagem que chegou (etapa 3).
// Quem confirma é a equipe. A pessoa nunca se confirma sozinha:
// o banco só deixa a equipe chamar confirmar_telefone.
// =============================================================================

// Código de erro do Postgres para "essa coluna não existe" (a migration 017 ainda não rodou).
const COLUNA_NAO_EXISTE = '42703'

// Diz se o telefone de quem está logado já está confirmado.
// Não recebe argumentos.
// Devolve { confirmado, telefone, erro }.
//   confirmado: true/false (mesma regra do banco: código, equipe ou comércio Verificado);
//   telefone: o da própria conta (o RLS só deixa ler o seu), para mostrar o final na tela.
// Se o banco ainda não tem a 017, devolve confirmado: true (a regra ainda não existe lá).
export async function buscarConfirmacaoDoTelefone() {
  if (!supabaseEstaConfigurado()) {
    return { confirmado: false, telefone: '', erro: 'O app ainda não está ligado ao banco.' }
  }

  const supabase = obterSupabase()
  const { data: sessao } = await supabase.auth.getUser()
  const id = sessao?.user?.id

  if (!id) {
    return { confirmado: false, telefone: '', erro: 'Entre na sua conta.' }
  }

  const [privado, publico] = await Promise.all([
    supabase.from('perfis_privados').select('telefone, papel, telefone_confirmado_em').eq('id', id).maybeSingle(),
    supabase.from('perfis').select('verificado').eq('id', id).maybeSingle(),
  ])

  // Banco sem a 017: não existe a regra, então ninguém é barrado.
  if (privado.error?.code === COLUNA_NAO_EXISTE) {
    return { confirmado: true, telefone: '', erro: '' }
  }

  if (privado.error || publico.error || !privado.data) {
    return { confirmado: false, telefone: '', erro: 'Não foi possível conferir o seu telefone agora.' }
  }

  return {
    confirmado: telefoneEstaConfirmado({
      confirmadoEm: privado.data.telefone_confirmado_em,
      papel: privado.data.papel,
      verificado: publico.data?.verificado,
    }),
    telefone: privado.data.telefone || '',
    erro: '',
  }
}

// Pede um código novo ao banco (gerar_codigo_telefone).
// Não recebe argumentos.
// Devolve { codigo, jaConfirmado, erro }.
//   codigo: os 6 números (só para mostrar na tela; não vai para o console nem para o armazenamento);
//   jaConfirmado: true quando o banco diz que não precisa (devolve null).
export async function gerarCodigoDoTelefone() {
  if (!supabaseEstaConfigurado()) {
    return { codigo: '', jaConfirmado: false, erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase().rpc('gerar_codigo_telefone')

  if (error) {
    return { codigo: '', jaConfirmado: false, erro: mensagemDoErroDoCodigo(error) }
  }

  if (!data) {
    return { codigo: '', jaConfirmado: true, erro: '' }
  }

  return { codigo: String(data), jaConfirmado: false, erro: '' }
}

// A equipe confirma o telefone de quem mandou a mensagem (confirmar_telefone).
// Recebe { telefone: o número de quem mandou, codigo: os 6 números da mensagem }.
// Devolve { confirmado, erro }.
//   confirmado: true quando deu certo; false quando o código não bate (o banco conta 1 tentativa).
//   erro: frase simples quando o banco recusa (conta não achada, código vencido, tentativas acabaram).
export async function confirmarTelefoneDeAlguem({ telefone, codigo }) {
  if (!supabaseEstaConfigurado()) {
    return { confirmado: false, erro: 'O app ainda não está ligado ao banco.' }
  }

  const { data, error } = await obterSupabase().rpc('confirmar_telefone', {
    p_telefone: telefoneDoRemetente(telefone),
    p_codigo: String(codigo || '').replace(/\D/g, ''),
  })

  if (error) {
    return { confirmado: false, erro: mensagemDoErroDaConfirmacao(error) }
  }

  return { confirmado: data === true, erro: '' }
}

// Pergunta ao banco se o WhatsApp de QUEM ANUNCIOU já foi confirmado pela equipe.
// Lê só o sim/não público (perfis.whatsapp_confirmado, migration 021): nunca o telefone.
// Recebe o id de quem anunciou.
// Devolve true, false ou null. null = não deu para saber (banco sem a 021, sem internet...),
// e nesse caso a tela simplesmente não mostra o selo, em vez de mostrar "não confirmado" sem certeza.
export async function buscarWhatsappConfirmadoDoAutor(autorId) {
  if (!autorId || !supabaseEstaConfigurado()) {
    return null
  }

  try {
    const { data, error } = await obterSupabase()
      .from('perfis')
      .select('whatsapp_confirmado')
      .eq('id', autorId)
      .maybeSingle()

    if (error || !data) {
      return null
    }

    return data.whatsapp_confirmado === true
  } catch {
    return null
  }
}
