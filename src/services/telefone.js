import { obterSupabase, supabaseEstaConfigurado } from '../lib/supabase.js'
import { mensagemDoErroDoCodigo, telefoneEstaConfirmado } from '../utils/confirmarTelefone.js'

// =============================================================================
// SERVIÇO DA CONFIRMAÇÃO DO TELEFONE (D24, migration 017)
//   • buscarConfirmacaoDoTelefone: o telefone da conta já está confirmado?
//   • gerarCodigoDoTelefone: pede ao banco um código novo de 6 números.
// Quem confirma é a equipe (etapa 3). A pessoa nunca se confirma sozinha:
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
