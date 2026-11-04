// =============================================================================
// MONTA A PÁGINA docs/TELAS.md (a galeria das telas do celular)
// Lê a lista de scripts/capturas/telas.js e escreve uma tabela por perfil,
// com 3 celulares por linha, o nome e o status de cada tela.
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

// Quantos celulares cabem em cada linha da tabela.
const POR_LINHA = 3

// Caminho da imagem de uma tela, a partir da raiz do projeto.
// Recebe o perfil (ex.: "visitante") e o nome do arquivo (ex.: "01-inicio").
// Devolve, por exemplo, "docs/telas/visitante/01-inicio.jpg".
export function caminhoDaImagem(perfil, arquivo) {
  return `docs/telas/${perfil}/${arquivo}.jpg`
}

// Escapa os caracteres que o HTML entende como código (< > & ").
// Recebe um texto. Devolve o texto seguro para colocar dentro da tabela.
function escaparHtml(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Uma célula da tabela: a foto (ou um aviso, se ainda não tem foto), o nome e o status.
// Recebe o perfil e a tela.
// Devolve o HTML da célula.
function montarCelula(perfil, tela) {
  const imagem = caminhoDaImagem(perfil, tela.arquivo)
  const nome = escaparHtml(tela.nome)
  const status = STATUS[tela.status] || STATUS.conferir
  const nota = tela.nota ? `<br><sub>${escaparHtml(tela.nota)}</sub>` : ''

  // O link da imagem é relativo a docs/ (onde fica o TELAS.md): "telas/visitante/01-inicio.jpg".
  const foto = existsSync(join(RAIZ, imagem))
    ? `<img src="${imagem.replace('docs/', '')}" width="220" alt="Tela ${nome} no celular">`
    : '<br>📷<br><sub>sem foto ainda</sub><br><br>'

  return `    <td align="center" valign="top" width="33%">${foto}<br><b>${nome}</b><br><sub>${status}</sub>${nota}</td>`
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

// A tabela de um perfil (título + linhas de 3 telas).
// Recebe o grupo da lista. Devolve o markdown do perfil.
function montarGrupo(grupo) {
  const linhas = emLinhas(grupo.telas, POR_LINHA)
    .map((linha) => `  <tr>\n${linha.map((tela) => montarCelula(grupo.perfil, tela)).join('\n')}\n  </tr>`)
    .join('\n')

  return `## ${grupo.titulo}\n\n<table>\n${linhas}\n</table>\n`
}

// Conta quantas telas há em cada status.
// Não recebe argumentos. Devolve { conferida, conferir, ajuste, total }.
export function contarStatus() {
  const conta = { conferida: 0, conferir: 0, ajuste: 0, total: 0 }
  for (const grupo of GRUPOS) {
    for (const tela of grupo.telas) {
      conta[tela.status in conta ? tela.status : 'conferir'] += 1
      conta.total += 1
    }
  }
  return conta
}

// Monta a página inteira.
// Recebe a data da última captura (texto) ou null.
// Devolve o markdown.
export function montarPagina(dataDasFotos = null) {
  const conta = contarStatus()
  const quando = dataDasFotos ? `Fotos tiradas em ${dataDasFotos}, num celular de 390 × 844.` : 'Fotos num celular de 390 × 844.'

  return `<!-- Esta página é gerada pelo script scripts/capturas/galeria.js. Não edite à mão:
     mude o status em scripts/capturas/telas.js e rode "npm run galeria". -->

<div align="center">

# 📱 Telas do ISAC Conecta no celular

**${conta.conferida}** ✅ conferidas · **${conta.conferir}** 🔍 a conferir · **${conta.ajuste}** 🟡 em ajuste · ${conta.total} telas

${quando}
O design de cada tela está no Figma: [ISAC CONECTA - MOBILE](https://www.figma.com/design/znliKOBTD6lG8lu9o9GTQq).

</div>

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
  const conta = contarStatus()
  console.log(`Galeria atualizada: docs/TELAS.md (${conta.conferida} conferidas de ${conta.total}).`)
}

// Rodando direto ("npm run galeria"), só escreve a página.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  escreverPagina()
}
