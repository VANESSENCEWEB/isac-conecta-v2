// =============================================================================
// VALIDAR O QUE A IA DEVOLVEU
// A IA pode errar o formato, inventar categoria ou mandar telefone torto.
// Aqui cada campo é conferido e corrigido. O que não tem conserto vira null.
// Nada da IA chega à tela sem passar por aqui.
// =============================================================================

import {
  type Categoria, type Rascunho, type TipoPreco,
  montarTitulo, normalizarTelefone, procurarAlerta,
} from './motor-local.ts'

export const CATEGORIAS: Categoria[] = ['produtos', 'servicos', 'imoveis', 'vagas', 'eventos', 'comunitario']
const TIPOS_DE_PRECO: TipoPreco[] = ['valor', 'a_combinar', 'gratis', 'diaria', 'salario']

// Tira emojis e espaços repetidos.
function limparTexto(valor: unknown, limite: number): string {
  if (typeof valor !== 'string') return ''
  return valor
    .replace(/[\p{Extended_Pictographic}️‍]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limite)
}

// Converte o preço para número (aceita 250, "250", "R$ 250,00"). Inválido = null.
function lerPreco(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  const numero = typeof valor === 'number' ? valor : Number(String(valor).replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.'))
  if (!Number.isFinite(numero) || numero < 0 || numero > 10_000_000) return null
  return Math.round(numero * 100) / 100
}

// Confere um item da IA.
// Recebe o item (do jeito que veio) e o texto original da mensagem.
// Devolve o rascunho corrigido, ou null se não for anúncio.
export function validarItem(item: Record<string, unknown>, textoOriginal: string, indice: number): Rascunho | null {
  if (item?.eh_anuncio !== true) return null

  // Categoria: só as 6 do app (RN08). Fora disso, a pessoa escolhe na Revisão.
  const categoria = CATEGORIAS.includes(item.categoria as Categoria) ? (item.categoria as Categoria) : null

  // Preço e tipo do preço, com as regras do RN03
  let preco = lerPreco(item.preco)
  let tipo_preco: TipoPreco = TIPOS_DE_PRECO.includes(item.tipo_preco as TipoPreco) ? (item.tipo_preco as TipoPreco) : 'valor'
  if (tipo_preco === 'gratis') preco = 0
  if (tipo_preco === 'a_combinar') preco = null
  if (preco === null && tipo_preco === 'valor') tipo_preco = 'a_combinar'
  if (preco === 0 && tipo_preco === 'valor') tipo_preco = 'gratis'

  // Título: sem emoji, até 80 letras, com a primeira maiúscula. Vazio = monta pelo texto.
  let titulo = limparTexto(item.titulo, 80) || montarTitulo(textoOriginal)
  titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1)

  // Alerta: o da IA + o das nossas regras (as regras rodam sempre, ver motor-local.ts)
  const alertaDaIA = limparTexto(item.alerta, 200) || null
  const alertaDasRegras = procurarAlerta(textoOriginal, preco)
  const alerta = [alertaDaIA, alertaDasRegras].filter(Boolean).join(' · ') || null

  const confianca = Number(item.confianca)

  return {
    indice,
    eh_anuncio: true,
    categoria,
    titulo,
    descricao: limparTexto(item.descricao, 1000) || textoOriginal.trim().slice(0, 1000),
    preco,
    tipo_preco,
    whatsapp: normalizarTelefone(item.whatsapp as string),
    bairro: limparTexto(item.bairro, 60) || null,
    alerta,
    confianca: Number.isFinite(confianca) ? Math.min(1, Math.max(0, confianca)) : 0.5,
  }
}
