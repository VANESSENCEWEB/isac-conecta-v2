// =============================================================================
// PREFERÊNCIAS DE ACESSIBILIDADE (menu lateral → "Acessibilidade")
// Três opções que a pessoa liga e desliga:
//   • textoMaior: aumenta as letras do site inteiro;
//   • altoContraste: textos e bordas mais escuros;
//   • menosAnimacao: para as animações (carrossel, pin, busca, grupo ao vivo).
// Ficam salvas só neste aparelho (localStorage). Não é dado pessoal e não vai para o banco.
// Cada opção vira uma classe no <html> (ex.: "a11y-texto-maior"), e o CSS faz o resto
// (src/styles/acessibilidade.css).
// Funções sem React, para dar para testar: src/utils/acessibilidade.test.js
// =============================================================================

// Nome da gaveta no localStorage.
export const CHAVE_ACESSIBILIDADE = 'isac-acessibilidade'

// Nome do aviso que o site dispara quando alguma opção muda (os hooks escutam).
export const EVENTO_ACESSIBILIDADE = 'isac:acessibilidade'

// As opções e a classe que cada uma coloca no <html>.
export const OPCOES_ACESSIBILIDADE = {
  textoMaior: 'a11y-texto-maior',
  altoContraste: 'a11y-alto-contraste',
  menosAnimacao: 'a11y-menos-animacao',
}

// Tudo desligado: é o começo de quem nunca mexeu.
export const PREFERENCIAS_PADRAO = { textoMaior: false, altoContraste: false, menosAnimacao: false }

// Limpa o que veio do localStorage (alguém pode ter mexido lá na mão).
// Recebe qualquer coisa.
// Devolve só as três opções conhecidas, cada uma true ou false.
export function preferenciasLimpas(valor) {
  const limpo = { ...PREFERENCIAS_PADRAO }

  if (valor && typeof valor === 'object') {
    for (const opcao of Object.keys(PREFERENCIAS_PADRAO)) {
      limpo[opcao] = valor[opcao] === true
    }
  }

  return limpo
}

// Lê as preferências salvas neste aparelho.
// Não recebe argumentos.
// Devolve as três opções. Se não der para ler (aba anônima, sem navegador), devolve tudo desligado.
export function lerPreferencias() {
  try {
    const texto = window.localStorage.getItem(CHAVE_ACESSIBILIDADE)
    return preferenciasLimpas(texto ? JSON.parse(texto) : null)
  } catch {
    return { ...PREFERENCIAS_PADRAO }
  }
}

// Guarda as preferências neste aparelho.
// Recebe as três opções.
// Não devolve valor. Se o navegador não deixar salvar, a opção vale só até fechar a aba.
export function salvarPreferencias(preferencias) {
  try {
    window.localStorage.setItem(CHAVE_ACESSIBILIDADE, JSON.stringify(preferenciasLimpas(preferencias)))
  } catch {
    // Sem localStorage (ex.: modo privado de alguns celulares): segue sem salvar.
  }
}

// Coloca ou tira as classes do <html> e avisa o resto do site.
// Recebe as três opções.
// Não devolve valor.
export function aplicarPreferencias(preferencias) {
  if (typeof document === 'undefined') {
    return
  }

  const limpas = preferenciasLimpas(preferencias)

  for (const [opcao, classe] of Object.entries(OPCOES_ACESSIBILIDADE)) {
    document.documentElement.classList.toggle(classe, limpas[opcao])
  }

  window.dispatchEvent(new CustomEvent(EVENTO_ACESSIBILIDADE, { detail: limpas }))
}

// Diz se a pessoa pediu menos animação, no aparelho ou no nosso menu.
// Não recebe argumentos.
// Devolve true ou false (false fora do navegador, como nos testes).
export function menosAnimacaoLigada() {
  if (typeof window === 'undefined') {
    return false
  }

  const doAparelho = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const doMenu = document.documentElement.classList.contains(OPCOES_ACESSIBILIDADE.menosAnimacao)
  return doAparelho || doMenu
}
