// =============================================================================
// PALETA DO MOTION
// O canvas não entende "var(--cor-...)" sozinho. Então lemos as cores dos tokens
// (src/styles/tokens.css) e entregamos para o desenho como um objeto simples.
// Assim nenhuma cor em hexadecimal fica escrita nos componentes (regra do AGENTS.md)
// e o motion acompanha o design system, inclusive o Alto contraste.
// =============================================================================

// Cada item: nome usado no desenho → token do CSS.
const TOKENS = {
  fundo: '--cor-fundo-pagina',
  superficie: '--cor-fundo-superficie',
  borda: '--cor-borda-padrao',
  verde: '--cor-acao-principal',
  tinta: '--cor-texto-principal',
  textoMudo: '--cor-texto-secundario',
  textoInverso: '--cor-texto-inverso',
  balaoWhatsapp: '--cor-balao-whatsapp',
  whatsapp: '--cor-whatsapp-escuro',
  acaoPublicar: '--cor-acao-publicar',
  textoSobrePublicar: '--cor-texto-sobre-publicar',
  sol: '--ilus-sol',
  nuvem: '--ilus-nuvem',
  espuma: '--ilus-espuma',
  areia: '--ilus-areia',
  areiaEscura: '--ilus-areia-escura',
  mar1: '--ilus-mar-1',
  mar2: '--ilus-mar-2',
  mar3: '--ilus-mar-3',
  sombra: '--ilus-sombra',
  sombraChao: '--ilus-chao-sombra',
  calca: '--ilus-calca',
  rosto: '--ilus-rosto',
  bochecha: '--ilus-bochecha',
  boca: '--ilus-boca',
  lingua: '--ilus-lingua',
}

// Famílias com 5 e 3 variações: casas de fundo, casas da frente, pele e cabelo.
const CASAS = [1, 2, 3, 4, 5]
const PESSOAS = [1, 2, 3]

// Lê uma variável CSS de um elemento.
// Recebe o estilo calculado do elemento e o nome da variável.
// Devolve o valor sem espaços (ex.: "#0f4d3a").
function lerVariavel(estilo, nome) {
  return estilo.getPropertyValue(nome).trim()
}

// Monta a paleta completa a partir do elemento do motion.
// Recebe o elemento (as variáveis CSS são herdadas dele).
// Devolve um objeto com todas as cores, as listas de casas/pele/cabelo e as fontes.
export function lerPaleta(elemento) {
  const estilo = window.getComputedStyle(elemento)
  const paleta = {}

  for (const [nome, token] of Object.entries(TOKENS)) {
    paleta[nome] = lerVariavel(estilo, token)
  }

  paleta.casasFundo = CASAS.map((n) => ({
    corpo: lerVariavel(estilo, `--ilus-casa-fundo-${n}`),
    telhado: lerVariavel(estilo, `--ilus-casa-fundo-${n}-telhado`),
  }))
  paleta.casasFrente = CASAS.map((n) => ({
    corpo: lerVariavel(estilo, `--ilus-casa-frente-${n}`),
    telhado: lerVariavel(estilo, `--ilus-casa-frente-${n}-telhado`),
  }))
  paleta.pele = PESSOAS.map((n) => lerVariavel(estilo, `--ilus-pele-${n}`))
  paleta.cabelo = PESSOAS.map((n) => lerVariavel(estilo, `--ilus-cabelo-${n}`))

  // As fontes do site: Bricolage Grotesque nos títulos e DM Sans no texto.
  paleta.fonteTitulo = lerVariavel(estilo, '--fonte-titulo') || 'sans-serif'
  paleta.fonteTexto = lerVariavel(estilo, '--fonte-texto') || 'sans-serif'
  return paleta
}
