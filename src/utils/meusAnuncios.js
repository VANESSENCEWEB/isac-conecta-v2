// =============================================================================
// MEUS ANÚNCIOS (regras puras, sem falar com o banco) · Etapa 8
// O que cada status permite e os textos do retorno da moderação (RF18).
// O banco confere tudo de novo (gatilho aplicar_regras_do_anuncio e RLS).
// =============================================================================

import { lerPreco } from './rascunhoAnuncio.js'

// A ordem dos filtros no topo da lista.
export const STATUS_DOS_FILTROS = ['todos', 'ajuste', 'pendente', 'ativo', 'recusado', 'encerrado']

export const NOMES_DOS_FILTROS = {
  todos: 'Todos',
  ajuste: 'Ajuste pedido',
  pendente: 'Em análise',
  ativo: 'No ar',
  recusado: 'Recusados',
  encerrado: 'Encerrados',
}

// Diz o que a pessoa pode fazer com o anúncio, conforme o status.
// Recebe o status.
// Devolve { editar, encerrar, excluir, publicarDeNovo }.
// Recusado e encerrado não voltam a ser editados (o banco também barra): publique de novo.
export function acoesDoStatus(status) {
  return {
    editar: ['pendente', 'ajuste', 'ativo'].includes(status),
    encerrar: ['pendente', 'ajuste', 'ativo'].includes(status),
    excluir: true,
    publicarDeNovo: status === 'recusado' || status === 'encerrado',
  }
}

// Texto que explica o status para quem anunciou.
// Recebe o status.
// Devolve uma frase curta.
export function explicacaoDoStatus(status) {
  const textos = {
    pendente: 'A equipe do ISAC está conferindo. Costuma levar até 1 dia.',
    ajuste: 'A equipe pediu uma correção. Edite e reenvie: ele volta para a análise.',
    ativo: 'Está na vitrine. Se você editar, ele sai do ar até ser aprovado de novo.',
    recusado: 'Não foi publicado. Veja o motivo abaixo. Se quiser, publique de novo corrigido.',
    encerrado: 'Você encerrou este anúncio. Ele não aparece mais na vitrine.',
  }

  return textos[status] || ''
}

// Conta quantos anúncios há em cada status, para os filtros.
// Recebe a lista de anúncios.
// Devolve { todos, pendente, ajuste, ativo, recusado, encerrado }.
export function contarPorStatus(anuncios) {
  const contagem = Object.fromEntries(STATUS_DOS_FILTROS.map((status) => [status, 0]))

  for (const anuncio of anuncios) {
    contagem.todos += 1

    if (anuncio.status in contagem) {
      contagem[anuncio.status] += 1
    }
  }

  return contagem
}

// Ordena: primeiro o que pede ação (ajuste), depois pendente, ativo, recusado e encerrado.
// Dentro de cada grupo, o mais recente primeiro.
// Recebe a lista.
// Devolve uma lista nova, ordenada.
export function ordenarMeusAnuncios(anuncios) {
  const peso = { ajuste: 0, pendente: 1, ativo: 2, recusado: 3, encerrado: 4 }

  return [...anuncios].sort((a, b) => {
    const diferenca = (peso[a.status] ?? 9) - (peso[b.status] ?? 9)
    return diferenca || String(b.atualizadoEm).localeCompare(String(a.atualizadoEm))
  })
}

// Prepara o formulário de edição a partir do anúncio salvo.
// Recebe o anúncio (no formato das telas).
// Devolve { titulo, categoria, precoTexto, tipoPreco, descricao, bairro }.
export function formularioDoAnuncio(anuncio) {
  let precoTexto = ''

  if (anuncio.tipoPreco === 'gratis') {
    precoTexto = '0'
  } else if (anuncio.preco != null) {
    precoTexto = String(anuncio.preco).replace('.', ',')
  }

  return {
    titulo: anuncio.titulo || '',
    categoria: anuncio.categoria || '',
    precoTexto,
    tipoPreco: anuncio.tipoPreco || 'a_combinar',
    descricao: anuncio.descricao || '',
    bairro: anuncio.bairro || '',
  }
}

// Confere o formulário de edição.
// Recebe o formulário.
// Devolve a lista de { campo, mensagem }; vazia quando dá para salvar.
export function errosDaEdicao(formulario) {
  const erros = []
  const titulo = formulario.titulo.trim()

  if (titulo.length < 3 || titulo.length > 80) {
    erros.push({ campo: 'titulo', mensagem: 'O título precisa ter entre 3 e 80 caracteres.' })
  }

  if (!formulario.categoria) {
    erros.push({ campo: 'categoria', mensagem: 'Escolha a categoria.' })
  }

  const preco = lerPreco(formulario.precoTexto, formulario.tipoPreco)

  if (preco.erro) {
    erros.push({ campo: 'preco', mensagem: preco.erro })
  }

  if (formulario.descricao.length > 1000) {
    erros.push({ campo: 'descricao', mensagem: 'A descrição pode ter até 1.000 caracteres.' })
  }

  const bairro = formulario.bairro.trim()

  if (bairro.length < 2 || bairro.length > 60) {
    erros.push({ campo: 'bairro', mensagem: 'Informe o bairro.' })
  }

  return erros
}

// Monta o que vai para o banco ao salvar a edição.
// O WhatsApp, o status e os campos da moderação NÃO vão: o banco cuida deles
// (o status volta para "pendente" sozinho).
// Recebe o formulário e o id numérico da categoria.
// Devolve o objeto do update.
export function mudancasDaEdicao(formulario, categoriaId) {
  const preco = lerPreco(formulario.precoTexto, formulario.tipoPreco)

  return {
    categoria_id: categoriaId,
    titulo: formulario.titulo.trim(),
    descricao: formulario.descricao.trim(),
    preco: preco.preco ?? null,
    tipo_preco: preco.tipoPreco || 'a_combinar',
    bairro: formulario.bairro.trim(),
  }
}
