// =============================================================================
// ROTEIRO DA ANIMAÇÃO "VITRINE EM AÇÃO" (card verde da página inicial)
// A ideia do app em 5 segundos, em loop, com 3 exemplos:
//   1. digitando → a mensagem chega no grupo, letra por letra;
//   2. lendo     → a IA passa o "scanner" e acha categoria, preço e bairro;
//   3. card      → vira um anúncio arrumado;
//   4. vitrine   → o anúncio entra na vitrine ("No ar").
// Funções puras (sem React), para testar: src/components/motion/roteiroVitrine.test.js
// =============================================================================

// Os exemplos. Os telefones já vêm escondidos (••••), como no resto do app.
export const EXEMPLOS_DA_VITRINE = [
  {
    nome: 'Marcos',
    texto: 'vendo fogão 4 bocas seminovo 250, retirar na vila social zap 81 9 9900-••••',
    destaques: ['fogão 4 bocas', '250', 'vila social'],
    categoria: 'produtos',
    rotuloCategoria: 'Produto',
    titulo: 'Fogão 4 bocas',
    preco: 'R$ 250',
    bairro: 'Vila Social',
  },
  {
    nome: 'Seu Zé',
    texto: 'precisa-se de ajudante de cozinha, seg a sex, no centro. chama no zap',
    destaques: ['ajudante de cozinha', 'seg a sex', 'centro'],
    categoria: 'vagas',
    rotuloCategoria: 'Vaga',
    titulo: 'Ajudante de cozinha',
    preco: 'Seg a sex',
    bairro: 'Centro',
  },
  {
    nome: 'Dona Rita',
    texto: 'alugo casa 2 quartos em gaibu, 800 por mês, perto da praia',
    destaques: ['casa 2 quartos', 'gaibu', '800'],
    categoria: 'imoveis',
    rotuloCategoria: 'Imóvel',
    titulo: 'Casa 2 quartos',
    preco: 'R$ 800/mês',
    bairro: 'Gaibu',
  },
]

// Quanto tempo cada fase fica na tela (ms) e quantas letras entram por vez.
export const TEMPOS_DA_VITRINE = {
  letra: 32,
  letrasPorVez: 2,
  lendo: 1500,
  card: 1700,
  vitrine: 2000,
}

// Ordem das fases (o número é o "degrau" das etapas lá em cima: Grupo, IA lê, Vitrine).
export const FASES = ['digitando', 'lendo', 'card', 'vitrine']

// Começo da animação.
export const ESTADO_INICIAL = { exemplo: 0, fase: 'digitando', letras: 0 }

// Estado parado, para quem pediu menos movimento: o primeiro exemplo já pronto na vitrine.
export const ESTADO_PARADO = { exemplo: 0, fase: 'vitrine', letras: Infinity }

// Calcula o próximo momento da animação.
// Recebe o estado { exemplo, fase, letras } e a lista de exemplos.
// Devolve { estado, espera }: o novo estado e quantos ms esperar até o seguinte.
export function proximoMomento(estado, exemplos = EXEMPLOS_DA_VITRINE) {
  const atual = exemplos[estado.exemplo]
  const total = Array.from(atual.texto).length

  if (estado.fase === 'digitando') {
    if (estado.letras < total) {
      const letras = Math.min(total, estado.letras + TEMPOS_DA_VITRINE.letrasPorVez)
      return { estado: { ...estado, letras }, espera: TEMPOS_DA_VITRINE.letra }
    }

    return { estado: { ...estado, fase: 'lendo' }, espera: TEMPOS_DA_VITRINE.lendo }
  }

  if (estado.fase === 'lendo') {
    return { estado: { ...estado, fase: 'card' }, espera: TEMPOS_DA_VITRINE.card }
  }

  if (estado.fase === 'card') {
    return { estado: { ...estado, fase: 'vitrine' }, espera: TEMPOS_DA_VITRINE.vitrine }
  }

  const proximo = (estado.exemplo + 1) % exemplos.length
  return { estado: { exemplo: proximo, fase: 'digitando', letras: 0 }, espera: TEMPOS_DA_VITRINE.letra }
}

// Corta a mensagem em pedaços, marcando as partes que a IA "achou".
// Recebe o texto e a lista de destaques (sem diferenciar maiúscula de minúscula).
// Devolve [{ texto, marcado }], na ordem. Sem destaques, devolve o texto inteiro num pedaço só.
export function trechosComDestaque(texto, destaques = []) {
  const minusculo = texto.toLowerCase()
  const achados = []

  for (const destaque of destaques) {
    const inicio = minusculo.indexOf(destaque.toLowerCase())
    if (destaque && inicio >= 0) {
      achados.push({ inicio, fim: inicio + destaque.length })
    }
  }

  achados.sort((a, b) => a.inicio - b.inicio)

  const trechos = []
  let posicao = 0

  for (const { inicio, fim } of achados) {
    if (inicio < posicao) continue // ignora destaque que se sobrepõe a outro
    if (inicio > posicao) trechos.push({ texto: texto.slice(posicao, inicio), marcado: false })
    trechos.push({ texto: texto.slice(inicio, fim), marcado: true })
    posicao = fim
  }

  if (posicao < texto.length) {
    trechos.push({ texto: texto.slice(posicao), marcado: false })
  }

  return trechos
}
