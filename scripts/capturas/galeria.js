// =============================================================================
// MONTA A PÁGINA docs/TELAS.md (a galeria das telas: celular + computador)
// Lê a lista de scripts/capturas/telas.js e escreve:
//   1. um resumo no topo (quantas telas prontas no celular e no computador);
//   2. a tabela "O que falta", com 📱 e 🖥️ de cada tela, para conferir rápido;
//   3. a galeria de cada perfil: o mockup (computador + celular), o nome e os dois status.
// Não tira fotos: só escreve o texto. Quem tira as fotos é o capturar.js.
//
// Rode com: npm run galeria
// =============================================================================

import { existsSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GRUPOS, STATUS } from './telas.js'

// Pasta raiz do projeto (dois níveis acima deste arquivo).
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

// Quantos mockups cabem em cada linha da galeria (são largos, então 2).
const POR_LINHA = 2

// Os status que contam como "pronto" e os que não contam na conta (não se aplica).
const PRONTO = 'conferida'
const FORA_DA_CONTA = 'nao-se-aplica'

// Caminho da foto do celular de uma tela, a partir da raiz do projeto.
// Recebe o perfil (ex.: "visitante") e o nome do arquivo (ex.: "01-inicio").
// Devolve, por exemplo, "docs/telas/visitante/01-inicio.jpg".
export function caminhoDaImagem(perfil, arquivo) {
  return `docs/telas/${perfil}/${arquivo}.jpg`
}

// Caminho do mockup (computador + celular) de uma tela.
// Recebe o perfil e o nome do arquivo.
// Devolve, por exemplo, "docs/telas/visitante/01-inicio-mockup.jpg".
export function caminhoDoMockup(perfil, arquivo) {
  return `docs/telas/${perfil}/${arquivo}-mockup.jpg`
}

// Status de cada aparelho de uma tela (o do computador começa em "a conferir").
// Recebe a tela. Devolve { celular, computador } com as chaves do STATUS.
export function statusDaTela(tela) {
  return {
    celular: tela.status in STATUS ? tela.status : 'conferir',
    computador: tela.desktop in STATUS ? tela.desktop : 'conferir',
  }
}

// Escapa os caracteres que o HTML entende como código (< > & ").
// Recebe um texto. Devolve o texto seguro para colocar dentro da tabela.
function escaparHtml(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// A imagem de uma tela: o mockup, se já tem; senão a foto do celular; senão um aviso.
// Recebe o perfil e a tela. Devolve o HTML da imagem.
function montarImagem(perfil, tela) {
  const nome = escaparHtml(tela.nome)
  const mockup = caminhoDoMockup(perfil, tela.arquivo)
  const celular = caminhoDaImagem(perfil, tela.arquivo)

  // Os links são relativos a docs/ (onde fica o TELAS.md): "telas/visitante/01-inicio-mockup.jpg".
  if (existsSync(join(RAIZ, mockup))) {
    return `<img src="${mockup.replace('docs/', '')}" width="420" alt="Tela ${nome} no computador e no celular">`
  }
  if (existsSync(join(RAIZ, celular))) {
    return `<img src="${celular.replace('docs/', '')}" width="160" alt="Tela ${nome} no celular">`
  }
  return '<br>📷<br><sub>sem foto ainda</sub><br><br>'
}

// Uma célula da galeria: a imagem, o nome e os dois status.
// Recebe o perfil e a tela. Devolve o HTML da célula.
function montarCelula(perfil, tela) {
  const { celular, computador } = statusDaTela(tela)
  const nome = escaparHtml(tela.nome)
  const nota = tela.nota ? `<br><sub>${escaparHtml(tela.nota)}</sub>` : ''

  return `    <td align="center" valign="top" width="50%">${montarImagem(perfil, tela)}<br><b>${nome}</b><br><sub>📱 ${STATUS[celular]} · 🖥️ ${STATUS[computador]}</sub>${nota}</td>`
}

// Divide uma lista em pedaços de tamanho fixo.
// Recebe a lista e o tamanho. Devolve uma lista de listas.
function emLinhas(lista, tamanho) {
  const linhas = []
  for (let inicio = 0; inicio < lista.length; inicio += tamanho) {
    linhas.push(lista.slice(inicio, inicio + tamanho))
  }
  return linhas
}

// A galeria de um perfil (título + linhas de 2 mockups).
// Recebe o grupo da lista. Devolve o markdown do perfil.
function montarGrupo(grupo) {
  const linhas = emLinhas(grupo.telas, POR_LINHA)
    .map((linha) => `  <tr>\n${linha.map((tela) => montarCelula(grupo.perfil, tela)).join('\n')}\n  </tr>`)
    .join('\n')

  return `## ${grupo.titulo}\n\n<table>\n${linhas}\n</table>\n`
}

// A tabela "O que falta": uma linha por tela, com o status no celular e no computador.
// Não recebe argumentos. Devolve o markdown da tabela.
function montarTabelaDoQueFalta() {
  const linhas = GRUPOS.flatMap((grupo) =>
    grupo.telas.map((tela) => {
      const { celular, computador } = statusDaTela(tela)
      const perfil = grupo.titulo.split(' ')[0]
      return `| ${perfil} ${escaparHtml(tela.nome)} | \`${tela.rota}\` | ${STATUS[celular]} | ${STATUS[computador]} |`
    }),
  )

  return ['| Tela | Rota | 📱 Celular | 🖥️ Computador |', '|---|---|---|---|', ...linhas].join('\n')
}

// Conta quantas telas há em cada status, separado por aparelho.
// Não recebe argumentos.
// Devolve { celular: { conferida, ..., total }, computador: { ... } }.
// "total" não conta as telas marcadas como "não se aplica".
export function contarStatus() {
  const vazio = () => ({ conferida: 0, conferir: 0, ajuste: 0, falta: 0, 'nao-se-aplica': 0, total: 0 })
  const conta = { celular: vazio(), computador: vazio() }

  for (const grupo of GRUPOS) {
    for (const tela of grupo.telas) {
      const status = statusDaTela(tela)
      for (const aparelho of ['celular', 'computador']) {
        conta[aparelho][status[aparelho]] += 1
        if (status[aparelho] !== FORA_DA_CONTA) {
          conta[aparelho].total += 1
        }
      }
    }
  }
  return conta
}

// Uma linha do resumo do topo para um aparelho.
// Recebe o ícone, o nome e a contagem daquele aparelho. Devolve o texto.
function linhaDoResumo(icone, nome, conta) {
  return `${icone} **${nome}:** **${conta[PRONTO]}** de ${conta.total} conferidas · ${conta.conferir} a conferir · ${conta.ajuste} em ajuste · ${conta.falta} faltam`
}

// Monta a página inteira.
// Recebe a data da última captura (texto) ou null.
// Devolve o markdown.
export function montarPagina(dataDasFotos = null) {
  const conta = contarStatus()
  const quando = dataDasFotos
    ? `Fotos tiradas em ${dataDasFotos}: computador de 1440 × 900 e celular de 390 × 844.`
    : 'Fotos: computador de 1440 × 900 e celular de 390 × 844.'

  return `<!-- Esta página é gerada pelo script scripts/capturas/galeria.js. Não edite à mão:
     mude o status em scripts/capturas/telas.js e rode "npm run galeria". -->

<div align="center">

# 🖥️📱 Telas do ISAC Conecta

${linhaDoResumo('📱', 'Celular', conta.celular)}<br>
${linhaDoResumo('🖥️', 'Computador', conta.computador)}

${quando}
O design de cada tela está no Figma: [ISAC CONECTA - MOBILE](https://www.figma.com/design/znliKOBTD6lG8lu9o9GTQq).

</div>

<details>
<summary><b>📋 O que falta (todas as telas, celular e computador)</b></summary>

${montarTabelaDoQueFalta()}

</details>

${GRUPOS.map(montarGrupo).join('\n')}
---

<sub>Para atualizar: \`npm run capturas\` (tira as fotos de novo) ou \`npm run galeria\` (só muda o status).
As telas "Usuários" e "Conta da equipe" ficam de fora porque mostram dados pessoais.</sub>
`
}

// Escreve a página no disco.
// Recebe a data da última captura (opcional). Não devolve valor.
export function escreverPagina(dataDasFotos = null) {
  const destino = join(RAIZ, 'docs', 'TELAS.md')
  writeFileSync(destino, montarPagina(dataDasFotos))
  const { celular, computador } = contarStatus()
  console.log(
    `Galeria atualizada: docs/TELAS.md (celular ${celular[PRONTO]}/${celular.total}, computador ${computador[PRONTO]}/${computador.total} conferidas).`,
  )
}

// Rodando direto ("npm run galeria"), só escreve a página.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  escreverPagina()
}
