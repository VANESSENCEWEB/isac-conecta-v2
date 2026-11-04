// =============================================================================
// TOPO DA PÁGINA INICIAL (hero)
// Funções puras, sem React e sem Supabase, para dar para testar sem internet:
//   • escolher quais anúncios de verdade flutuam no topo;
//   • montar o link da busca "Ver anúncios do meu bairro";
//   • limpar o bairro que chega pelo endereço (?bairro=).
// Testes: src/utils/topoDoInicio.test.js
// =============================================================================

import { menosAnimacaoLigada } from './acessibilidade.js'

// Quantos cards flutuam no topo (mais que isso polui a tela do celular).
export const CARDS_NO_TOPO = 4

// Tamanho máximo do nome de um bairro (o mesmo limite do cadastro).
const TAMANHO_DO_BAIRRO = 60

// Escolhe os anúncios do topo.
// Recebe os destaques pagos e os mais recentes (os dois já convertidos para as telas).
// Devolve até CARDS_NO_TOPO anúncios, sem repetir:
//   primeiro os destaques, depois os recentes; quem tem foto passa na frente.
export function escolherAnunciosDoTopo(destaques = [], recentes = [], limite = CARDS_NO_TOPO) {
  const vistos = new Set()
  const juntos = []

  for (const anuncio of [...destaques, ...recentes]) {
    if (anuncio?.id && !vistos.has(anuncio.id)) {
      vistos.add(anuncio.id)
      juntos.push(anuncio)
    }
  }

  // "sort" mantém a ordem de quem empata, então destaques continuam antes dos recentes.
  const comFotoPrimeiro = juntos.sort((a, b) => Number(temFoto(b)) - Number(temFoto(a)))
  return comFotoPrimeiro.slice(0, limite)
}

// Diz se o anúncio tem pelo menos uma foto.
// Recebe o anúncio.
// Devolve true ou false.
function temFoto(anuncio) {
  return Array.isArray(anuncio.fotos) && anuncio.fotos.length > 0
}

// Limpa o nome do bairro (vindo do seletor ou do endereço).
// Recebe o texto.
// Devolve o bairro sem espaços sobrando e com no máximo 60 letras, ou vazio.
export function bairroLimpo(texto) {
  return String(texto || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TAMANHO_DO_BAIRRO)
}

// Monta o link da vitrine com a busca e o bairro escolhidos no topo.
// Recebe { texto, bairro }.
// Devolve "/vitrine", ou "/vitrine?q=fogão&bairro=Gaibu" (com os acentos codificados).
export function linkDaBuscaDoTopo({ texto = '', bairro = '' } = {}) {
  const parametros = new URLSearchParams()
  const busca = String(texto || '').trim().slice(0, 80)
  const lugar = bairroLimpo(bairro)

  if (busca) {
    parametros.set('q', busca)
  }

  if (lugar) {
    parametros.set('bairro', lugar)
  }

  const resto = parametros.toString()
  return resto ? `/vitrine?${resto}` : '/vitrine'
}

// Diz se a pessoa pediu menos movimento: no aparelho ("reduzir movimento")
// ou no menu do site (Acessibilidade → Menos animação).
// Não recebe argumentos.
// Devolve true ou false (false fora do navegador, como nos testes).
export function prefereMenosMovimento() {
  return menosAnimacaoLigada()
}

// As ordens que a vitrine entende (iguais às do seletor da vitrine).
export const ORDENS_DA_VITRINE = ['recentes', 'preco']

// Monta o link da vitrine com tudo o que a folha de Filtros escolheu.
// Recebe { texto, categoria, bairro, ordem }. Todos são opcionais.
// Devolve "/vitrine" ou, por exemplo, "/vitrine?q=fog%C3%A3o&categoria=produtos&bairro=Gaibu&ordem=preco".
// "todos" e "recentes" são o padrão da vitrine, então não entram no link.
export function linkDaVitrine({ texto = '', categoria = 'todos', bairro = '', ordem = 'recentes' } = {}) {
  const parametros = new URLSearchParams()
  const busca = String(texto || '').trim().slice(0, 80)
  const lugar = bairroLimpo(bairro)
  const categoriaLimpa = /^[a-z]{1,20}$/.test(String(categoria)) ? categoria : 'todos'

  if (busca) parametros.set('q', busca)
  if (categoriaLimpa !== 'todos') parametros.set('categoria', categoriaLimpa)
  if (lugar) parametros.set('bairro', lugar)
  if (ORDENS_DA_VITRINE.includes(ordem) && ordem !== 'recentes') parametros.set('ordem', ordem)

  const resto = parametros.toString()
  return resto ? `/vitrine?${resto}` : '/vitrine'
}
