// =============================================================================
// TIRA AS FOTOS DAS TELAS DO CELULAR E ATUALIZA A GALERIA
//
// Rode com: npm run capturas
//
// O que ele faz, passo a passo:
//   1. liga o site no seu computador (o mesmo "npm run dev", numa porta só dele);
//   2. abre um celular de mentira (390 × 844, tela nítida, sem animações);
//   3. para cada tela da lista (scripts/capturas/telas.js), abre o endereço e tira a foto;
//   4. nas telas que precisam de conta, entra antes com a conta de teste daquele perfil;
//   5. salva as fotos em docs/telas/<perfil>/ e refaz a página docs/TELAS.md.
//
// Precisa:
//   • do .env com VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (as telas mostram os anúncios reais);
//   • das contas de teste no .env (CAPTURA_MORADOR_TELEFONE, CAPTURA_MORADOR_SENHA, etc.).
//     Sem a conta de um perfil, as telas dele são puladas e a foto antiga continua.
//
// Segurança: as senhas só são lidas do .env e nunca aparecem na tela nem nas fotos.
// =============================================================================

import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { caminhoDaImagem, escreverPagina } from './galeria.js'
import { GRUPOS } from './telas.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

// Porta do site durante as fotos (diferente da 5173, para não brigar com o seu npm run dev).
const PORTA = 5199

// Tamanho do celular (iPhone 14/15) e nitidez (2 = tela "retina", fica bonito no GitHub).
const CELULAR = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }

// Qualidade do JPG (0 a 100). 82 fica nítido e leve (~100 KB por tela).
const QUALIDADE = 82

// Onde cada tipo de conta entra e o nome das variáveis do .env.
const CONTAS = {
  morador: { tela: '/entrar', variavel: 'CAPTURA_MORADOR' },
  comercio: { tela: '/entrar', variavel: 'CAPTURA_COMERCIO' },
  equipe: { tela: '/equipe/entrar', variavel: 'CAPTURA_EQUIPE' },
}

// Espera um pouco: as fotos e a lista de anúncios chegam do banco depois da página.
// Recebe os milissegundos. Devolve uma promessa que termina depois desse tempo.
function esperar(ms) {
  return new Promise((resolver) => setTimeout(resolver, ms))
}

// Liga o site (Vite) só para as fotos.
// Não recebe argumentos. Devolve o servidor (para desligar no fim) e o endereço.
async function ligarSite() {
  const servidor = await createServer({
    root: RAIZ,
    logLevel: 'error',
    server: { port: PORTA, strictPort: true, open: false },
  })
  await servidor.listen()
  return { servidor, endereco: `http://localhost:${PORTA}` }
}

// Lê telefone e senha da conta de teste no .env.
// Recebe o tipo da conta ("morador", "comercio" ou "equipe").
// Devolve { telefone, senha } ou null, se faltar alguma das duas.
function lerConta(tipo) {
  const { variavel } = CONTAS[tipo]
  const telefone = process.env[`${variavel}_TELEFONE`]
  const senha = process.env[`${variavel}_SENHA`]
  return telefone && senha ? { telefone, senha } : null
}

// Entra com a conta de teste, preenchendo a tela de Entrar como uma pessoa faria.
// Recebe a página do navegador, o endereço do site e o tipo da conta.
// Devolve true se entrou, false se não deu.
async function entrar(pagina, endereco, tipo) {
  const conta = lerConta(tipo)
  if (!conta) {
    return false
  }

  await pagina.goto(`${endereco}${CONTAS[tipo].tela}`)
  await pagina.fill('#telefone', conta.telefone)
  await pagina.fill('#senha', conta.senha)
  await pagina.click('button[type="submit"]')

  // Deu certo quando a página sai da tela de Entrar.
  try {
    await pagina.waitForURL((url) => !url.pathname.endsWith('/entrar'), { timeout: 15000 })
    return true
  } catch {
    return false
  }
}

// Faz o passo extra antes da foto (abrir o menu, abrir o 1º anúncio...).
// Recebe a página e o nome do passo. Devolve true se deu certo.
async function fazerPasso(pagina, passo) {
  const seletores = {
    menu: 'button[aria-label="Abrir menu"]',
    primeiroAnuncio: 'main a[href^="/anuncio/"]',
    primeiroMeuAnuncio: 'main a[href^="/meus-anuncios/"]',
    primeiroDaFila: 'main a[href^="/equipe/anuncio/"]',
  }
  const seletor = seletores[passo]
  if (!seletor) {
    return true
  }

  const alvo = pagina.locator(seletor).first()
  if ((await alvo.count()) === 0) {
    return false
  }

  await alvo.click()
  await esperar(1200)
  return true
}

// Abre uma tela e tira a foto.
// Recebe a página, o endereço do site, o perfil e a tela da lista.
// Devolve true se a foto foi salva.
async function fotografar(pagina, endereco, perfil, tela) {
  await pagina.goto(`${endereco}${tela.rota}`, { waitUntil: 'networkidle' }).catch(() => {})
  await esperar(1500)

  if (tela.abrir && !(await fazerPasso(pagina, tela.abrir))) {
    console.log(`  ⚠️  ${perfil}/${tela.arquivo}: não achei o que abrir (${tela.abrir}). Pulei.`)
    return false
  }

  // Volta ao topo antes da foto (menos no menu, que é por cima da página).
  if (tela.abrir !== 'menu') {
    await pagina.evaluate(() => window.scrollTo(0, 0))
    await esperar(300)
  }

  const destino = join(RAIZ, caminhoDaImagem(perfil, tela.arquivo))
  mkdirSync(dirname(destino), { recursive: true })
  await pagina.screenshot({ path: destino, type: 'jpeg', quality: QUALIDADE })
  console.log(`  📸 ${perfil}/${tela.arquivo}.jpg`)
  return true
}

// Tira as fotos de um perfil inteiro, num navegador limpo (sem login de outro perfil).
// Recebe o navegador, o endereço e o grupo da lista. Não devolve valor.
async function fotografarGrupo(navegador, endereco, grupo) {
  console.log(`\n${grupo.titulo}`)

  // reducedMotion: 'reduce' deixa o site parado (o mesmo do "Menos animação"): fotos sempre iguais.
  const contexto = await navegador.newContext({ ...CELULAR, reducedMotion: 'reduce', locale: 'pt-BR' })
  const pagina = await contexto.newPage()

  if (grupo.conta) {
    if (!lerConta(grupo.conta)) {
      console.log(`  ⏭️  Sem conta de teste no .env (${CONTAS[grupo.conta].variavel}_TELEFONE e _SENHA). Pulei este perfil.`)
      await contexto.close()
      return
    }

    if (!(await entrar(pagina, endereco, grupo.conta))) {
      console.log('  ❌ Não consegui entrar com a conta de teste. Confira telefone e senha no .env.')
      await contexto.close()
      return
    }
  }

  for (const tela of grupo.telas) {
    try {
      await fotografar(pagina, endereco, grupo.perfil, tela)
    } catch (erro) {
      console.log(`  ⚠️  ${grupo.perfil}/${tela.arquivo}: ${erro.message.split('\n')[0]}`)
    }
  }

  await contexto.close()
}

// Começo de tudo: liga o site, tira as fotos de cada perfil, desliga e refaz a galeria.
// Não recebe argumentos. Não devolve valor.
async function principal() {
  if (!process.env.VITE_SUPABASE_URL) {
    console.log('⚠️  Sem VITE_SUPABASE_URL no .env: as telas vão aparecer sem os anúncios do banco.')
  }

  const { servidor, endereco } = await ligarSite()
  const navegador = await chromium.launch()

  try {
    for (const grupo of GRUPOS) {
      await fotografarGrupo(navegador, endereco, grupo)
    }
  } finally {
    await navegador.close()
    await servidor.close()
  }

  const hoje = new Date().toLocaleDateString('pt-BR')
  escreverPagina(hoje)
  console.log('\nPronto! Abra docs/TELAS.md (no GitHub fica com as fotos lado a lado).')
}

principal().catch((erro) => {
  console.error('Deu erro nas capturas:', erro.message)
  process.exit(1)
})
