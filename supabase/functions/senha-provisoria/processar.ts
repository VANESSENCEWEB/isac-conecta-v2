// =============================================================================
// O PASSO A PASSO DA SENHA PROVISÓRIA (sem saber de HTTP nem de Supabase)
// Quem fala com o banco é passado de fora (o "banco" abaixo). Nos testes, um banco falso.
//
// Ordem, pensada para nunca deixar a equipe sem a senha depois que ela foi trocada:
//   1. confere o formato do id da conta;
//   2. o banco autoriza (migration 020): a pessoa que pediu é da equipe? a conta pode receber?
//      Se não, PARA AQUI e nada muda;
//   3. sorteia a senha e troca na conta (se falhar, nada foi registrado e nada mudou);
//   4. registra quem gerou e apaga o código de recuperação antigo;
//   5. devolve a senha UMA vez, para a equipe mandar pelo WhatsApp.
// Se o passo 4 falhar, a senha JÁ mudou: a equipe recebe a senha mesmo assim, com um aviso.
// Nunca escreve a senha, o telefone ou o id em log.
// =============================================================================

import { gerarSenhaProvisoria, limparIdDaConta } from './regras.ts'

// O que a função precisa do mundo de fora.
export type Banco = {
  // Pergunta ao banco se quem pediu (a equipe) pode gerar a senha desta conta.
  // Devolve { ok: true, nome, moderador } se pode, ou { ok: false, mensagem } com o aviso do banco.
  autorizar(perfilId: string): Promise<{ ok: true; nome: string; moderador: string } | { ok: false; mensagem: string }>
  // Troca a senha da conta. Devolve true se deu certo.
  trocarSenha(perfilId: string, senha: string): Promise<boolean>
  // Guarda o registro e apaga o código de recuperação antigo. Devolve true se deu certo.
  registrar(perfilId: string, moderador: string): Promise<boolean>
}

// Resposta pronta para virar HTTP: status e corpo.
export type Resultado = { status: number; corpo: Record<string, unknown> }

// Avisos do banco que podem ir para a tela, com o status certo de cada um.
// Qualquer outro erro vira uma frase genérica (nada de detalhe técnico).
const AVISOS_DO_BANCO: { trecho: string; status: number }[] = [
  { trecho: 'Só a equipe', status: 403 },
  { trecho: 'própria conta', status: 400 },
  { trecho: 'Conta não encontrada', status: 404 },
  { trecho: 'alguém da equipe', status: 400 },
  { trecho: 'Espere um minuto', status: 429 },
]

// Traduz o aviso do banco para status e frase.
// Recebe a mensagem que o banco devolveu.
// Devolve { status, erro }.
function traduzirAviso(mensagem: string): { status: number; erro: string } {
  const achado = AVISOS_DO_BANCO.find((aviso) => mensagem.includes(aviso.trecho))

  if (achado) {
    return { status: achado.status, erro: mensagem }
  }

  return { status: 500, erro: 'Não deu para gerar a senha agora. Tente de novo em instantes.' }
}

// Faz a senha provisória.
// Recebe o corpo do pedido ({ perfil_id }), o banco e (só nos testes) o gerador de senha.
// Devolve { status, corpo }, sempre com frases simples.
export async function criarSenhaProvisoria(
  entrada: unknown,
  banco: Banco,
  gerarSenha: () => string = gerarSenhaProvisoria,
): Promise<Resultado> {
  const pedido = (entrada && typeof entrada === 'object' ? entrada : {}) as Record<string, unknown>

  const perfilId = limparIdDaConta(pedido.perfil_id)
  if (!perfilId) {
    return { status: 400, corpo: { erro: 'Escolha a conta que vai receber a senha.' } }
  }

  const autorizacao = await banco.autorizar(perfilId)
  if (!autorizacao.ok) {
    const { status, erro } = traduzirAviso(autorizacao.mensagem)
    return { status, corpo: { erro } }
  }

  const senha = gerarSenha()

  const trocou = await banco.trocarSenha(perfilId, senha)
  if (!trocou) {
    return { status: 500, corpo: { erro: 'Não deu para trocar a senha agora. Nada foi alterado: tente de novo.' } }
  }

  const registrou = await banco.registrar(perfilId, autorizacao.moderador)

  return {
    status: 200,
    corpo: {
      ok: true,
      nome: autorizacao.nome,
      // A senha aparece só desta vez: o banco não guarda. A tela mostra e a equipe copia.
      senha,
      aviso: registrou
        ? ''
        : 'A senha foi trocada, mas o registro não foi salvo. Mande a senha mesmo assim e avise a coordenação.',
    },
  }
}
