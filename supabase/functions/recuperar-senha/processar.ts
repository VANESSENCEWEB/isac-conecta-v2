// =============================================================================
// O PASSO A PASSO DA RECUPERAÇÃO (sem saber de HTTP nem de Supabase)
// Quem fala com o banco é passado de fora (o "banco" abaixo). Nos testes, um banco falso.
//
// Ordem, pensada para a pessoa não perder o código por engano:
//   1. confere o formato (telefone, código e senha): erro aqui NÃO conta tentativa;
//   2. o banco confere o código (erro conta tentativa; 5 erros bloqueiam 30 min);
//   3. troca a senha (se falhar, o código antigo continua valendo);
//   4. só então renova o código e entrega o novo para a tela mostrar.
// Nunca escreve telefone, código ou senha em log.
// =============================================================================

import { limparCodigo, limparTelefone, senhaValida } from './regras.ts'

// O que a função precisa do mundo de fora.
export type Banco = {
  // Confere o código. Devolve o id da conta se certo, null se errado/inexistente,
  // e bloqueada=true se a conta estiver bloqueada por erros.
  conferirCodigo(telefone: string, codigo: string): Promise<{ perfilId: string | null; bloqueada: boolean }>
  // Troca a senha da conta. Devolve true se deu certo.
  trocarSenha(perfilId: string, senha: string): Promise<boolean>
  // Gera o código novo (XXXX-XXXX-XXXX). Devolve null se não conseguiu.
  renovarCodigo(perfilId: string): Promise<string | null>
}

// Resposta pronta para virar HTTP: status e corpo.
export type Resultado = { status: number; corpo: Record<string, unknown> }

// Faz a recuperação.
// Recebe o corpo do pedido ({ telefone, codigo, senha }) e o banco.
// Devolve { status, corpo }, sempre com frases simples (sem detalhe técnico).
export async function recuperarSenha(entrada: unknown, banco: Banco): Promise<Resultado> {
  const pedido = (entrada && typeof entrada === 'object' ? entrada : {}) as Record<string, unknown>

  const telefone = limparTelefone(pedido.telefone)
  if (!telefone) {
    return { status: 400, corpo: { erro: 'Use o telefone com DDD, só números.' } }
  }

  const codigo = limparCodigo(pedido.codigo)
  if (!codigo) {
    return { status: 400, corpo: { erro: 'O código tem 12 letras e números. Confira e tente de novo.' } }
  }

  if (!senhaValida(pedido.senha)) {
    return { status: 400, corpo: { erro: 'A senha precisa ter pelo menos 8 caracteres, com letras e números.' } }
  }

  const conferencia = await banco.conferirCodigo(telefone, codigo)

  if (conferencia.bloqueada) {
    return { status: 429, corpo: { erro: 'Muitas tentativas. Tente de novo em 30 minutos ou fale com o ISAC.' } }
  }

  if (!conferencia.perfilId) {
    // Mesma frase para telefone que não existe e para código errado.
    return { status: 400, corpo: { erro: 'Telefone ou código incorretos. Confira e tente de novo.' } }
  }

  const trocou = await banco.trocarSenha(conferencia.perfilId, pedido.senha as string)
  if (!trocou) {
    return { status: 500, corpo: { erro: 'Não deu para trocar a senha agora. O seu código continua valendo: tente de novo.' } }
  }

  const codigoNovo = await banco.renovarCodigo(conferencia.perfilId)

  return {
    status: 200,
    corpo: {
      ok: true,
      // O código usado não vale mais. Este é o novo: a tela precisa mostrar para a pessoa anotar.
      codigo_novo: codigoNovo,
      aviso: codigoNovo ? '' : 'Senha trocada. Entre e gere um código novo em Perfil → Meus dados.',
    },
  }
}
