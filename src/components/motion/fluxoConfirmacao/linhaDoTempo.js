// =============================================================================
// LINHA DO TEMPO DO MOTION "CONFIRMAR O WHATSAPP"
// Lógica pura: só números, sem tela e sem React. Por isso dá para testar com
//   node --test src/components/motion/fluxoConfirmacao/linhaDoTempo.test.js
//
// A ideia central: o desenho de cada quadro é uma FUNÇÃO DO TEMPO.
// Dado o segundo t (0 a 10), sempre sai o mesmo quadro. Nada fica guardado
// de um quadro para o outro. Isso evita bugs de "animação que travou no meio".
//
// A história (10 s):
//   0–2 s    a pessoa manda o código pelo WhatsApp para o ISAC
//   2–4,5 s  a mensagem vira um envelope e sai voando
//   4,5–7 s  o envelope atravessa o bairro (casas e ondas da praia)
//   7–9,5 s  chega no cartão do Instituto ISAC: o pedido cai na caixa de entrada,
//            o código é conferido ("Código conferido") e vira "Verificado pelo ISAC"
//   9,7–11 s "WhatsApp confirmado · Pronto para anunciar"
// =============================================================================

// O palco tem sempre 1000 de altura (unidades lógicas). A largura muda conforme o
// formato: "retrato" (celular, 9:10) ou "largo" (computador, banner 2,2:1).
// O desenho é feito nessa medida e depois escalado para o tamanho real da tela.
export const ALTURA = 1000

// A história dura 11,2 s; depois a cena final fica parada por 1,5 s e recomeça.
export const DURACAO = 11.2
export const CICLO = 12.7

// A câmera fica parada, acelera, cruza e freia (valores em segundos).
const CAMERA = { inicio: 3.0, aceleracao: 0.9, fimDoCruzeiro: 6.3, freada: 0.8 }
const FATOR_DA_VELOCIDADE = CAMERA.aceleracao / 2 + (CAMERA.fimDoCruzeiro - (CAMERA.inicio + CAMERA.aceleracao)) + CAMERA.freada / 2

// Monta o conjunto de medidas de um formato do palco.
// Recebe: nome, largura do palco, distância que a câmera anda, quanto o envelope
// "fica para trás" na viagem, onde a conta do sol e das nuvens começa, e quantos
// pontos antes do destino ficam as 3 casinhas-estação.
// Devolve o objeto "formato", usado por todas as cenas.
function criarFormato({ nome, largura, distancia, recuo, solX, nuvens, estacoesAntes }) {
  const centroX = largura / 2
  const destino = distancia + centroX
  return {
    nome,
    largura,
    altura: ALTURA,
    centroX,
    // Quanto o desenho "de retrato" (feito para 900 de largura) é empurrado para ficar no meio.
    deslocamento: (largura - 900) / 2,
    distancia,
    // Posição (no mundo) onde o envelope termina: centro do palco quando a câmera para.
    destino,
    // Em que x da tela o envelope está durante a viagem (fica "para trás" do centro).
    xDaViagem: centroX - recuo,
    velocidadeDaCamera: distancia / FATOR_DA_VELOCIDADE,
    inicioDoCaminho: centroX + 500,
    bordaDoMar: largura + 60,
    solX,
    nuvens,
    estacoes: estacoesAntes.map((antes) => destino - antes),
  }
}

// Celular: o palco é quase quadrado (900 × 1000).
export const FORMATO_RETRATO = criarFormato({
  nome: 'retrato',
  largura: 900,
  distancia: 3600,
  recuo: 150,
  solX: 1420,
  nuvens: [
    [1500, 120, 0.7],
    [2000, 230, 0.55],
    [2700, 110, 0.8],
  ],
  estacoesAntes: [2050, 1450, 850],
})

// Computador: banner largo (2200 × 1000) no alto da página.
export const FORMATO_LARGO = criarFormato({
  nome: 'largo',
  largura: 2200,
  distancia: 4400,
  recuo: 300,
  solX: 1750,
  nuvens: [
    [300, 120, 0.7],
    [1500, 230, 0.55],
    [2300, 110, 0.8],
    [3100, 220, 0.7],
    [3900, 120, 0.6],
    [4700, 230, 0.8],
  ],
  estacoesAntes: [2300, 1600, 900],
})

// ----------------------------------------------------------------------------
// Funções de suavização (easing). Todas recebem x entre 0 e 1 e devolvem
// um valor perto de 0 a 1.
// ----------------------------------------------------------------------------

// Mantém o número dentro de um intervalo.
// Recebe o valor, o mínimo e o máximo. Devolve o valor "preso" entre os dois.
export function limitar(x, minimo = 0, maximo = 1) {
  return Math.min(maximo, Math.max(minimo, x))
}

// Valor entre a e b. Recebe a, b e t (0 a 1). Devolve o ponto no meio do caminho.
export function interpolar(a, b, t) {
  return a + (b - a) * t
}

// Quanto do trecho [inicio, fim] já passou no instante t, de 0 a 1.
// Antes do início devolve 0; depois do fim devolve 1.
export function progresso(t, inicio, fim) {
  return limitar((t - inicio) / (fim - inicio))
}

// Começa devagar, acelera no meio e termina devagar.
export function suaveNosDois(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

// Começa rápido e termina devagar (bom para algo que "chega").
export function saida(x) {
  return 1 - Math.pow(1 - x, 3)
}

// Começa devagar e termina rápido (bom para algo que "parte").
export function entrada(x) {
  return x * x * x
}

// Passa um pouquinho do ponto final e volta (efeito "pop" de elástico).
export function pop(x) {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

// Degrau suave entre dois instantes: 0 antes de a, 1 depois de b.
export function degrau(a, b, t) {
  const x = limitar((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}

// Sobe até 1 na metade do caminho e desce de volta a 0 (bom para um "apertão").
export function triangulo(x) {
  return x < 0.5 ? x * 2 : (1 - x) * 2
}

// Gerador de números "aleatórios" com semente: a mesma semente dá sempre a
// mesma sequência. Serve para o cenário (casas) ser igual em todo quadro.
// Recebe a semente (um número). Devolve uma função que, a cada chamada, dá um número de 0 a 1.
export function geradorComSemente(semente) {
  let estado = semente
  return function proximo() {
    estado += 0x6d2b79f5
    let t = Math.imul(estado ^ (estado >>> 15), estado | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ----------------------------------------------------------------------------
// Tempo do relógio → tempo da história
// ----------------------------------------------------------------------------

// Converte os segundos corridos do relógio no segundo da história.
// Recebe os segundos desde o início (pode passar de 11,5: aí recomeça).
// Devolve um número de 0 até quase 10 (a cena final fica parada de 10 a 11,5).
export function tempoDoCiclo(segundos) {
  const noCiclo = ((segundos % CICLO) + CICLO) % CICLO
  return Math.min(noCiclo, DURACAO - 0.0001)
}

// ----------------------------------------------------------------------------
// Câmera, caminho e envelope
// ----------------------------------------------------------------------------

// Quanto o mundo já andou para a esquerda no instante t.
// Recebe o segundo da história e o formato. Devolve a posição da câmera (0 até formato.distancia).
export function posicaoDaCamera(t, formato = FORMATO_RETRATO) {
  const { inicio, aceleracao, fimDoCruzeiro, freada } = CAMERA
  const v = formato.velocidadeDaCamera

  if (t <= inicio) {
    return 0
  }

  if (t < inicio + aceleracao) {
    const u = t - inicio
    return (v * u * u) / (2 * aceleracao)
  }

  const fimDaAceleracao = (v * aceleracao) / 2

  if (t < fimDoCruzeiro) {
    return fimDaAceleracao + v * (t - (inicio + aceleracao))
  }

  const fimDoCruzeiroPos = fimDaAceleracao + v * (fimDoCruzeiro - (inicio + aceleracao))

  if (t < fimDoCruzeiro + freada) {
    const u = t - fimDoCruzeiro
    return fimDoCruzeiroPos + v * u - (v * u * u) / (2 * freada)
  }

  return formato.distancia
}

// Altura (y) do caminho que o envelope segue, em cada ponto do mundo.
// Recebe o x do mundo e o formato. Devolve o y. Perto do destino o caminho fica reto.
export function alturaDoCaminho(x, formato = FORMATO_RETRATO) {
  const d = formato.destino
  const base = interpolar(300, 235, degrau(d - 650, d + 50, x))
  const ondulacao = 45 * (1 - degrau(d - 300, d + 100, x))
  return base + ondulacao * Math.sin(x / 260 + 0.6)
}

// Onde o envelope está no instante t.
// Recebe o segundo da história e o formato.
// Devolve { x, y, mundoX }: x e y na tela do palco; mundoX é o x no mundo (para o rastro).
export function posicaoDoEnvelope(t, formato = FORMATO_RETRATO) {
  const camera = posicaoDaCamera(t, formato)
  let xTela = formato.centroX
  let y = 400

  if (t >= 3.0) {
    xTela =
      t < 6.4
        ? interpolar(formato.centroX, formato.xDaViagem, suaveNosDois(progresso(t, 3.0, 4.6)))
        : interpolar(formato.xDaViagem, formato.centroX, suaveNosDois(progresso(t, 6.4, 7.2)))
    const noCaminho = alturaDoCaminho(camera + xTela, formato)
    y = interpolar(400, noCaminho, degrau(3.0, 4.0, t)) + 5 * Math.sin(t * 6) * degrau(3.4, 4.0, t)
  }

  return { x: xTela, y, mundoX: camera + xTela }
}
