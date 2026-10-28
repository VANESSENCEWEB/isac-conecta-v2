// =============================================================================
// PROCESSAR: junta todas as peças, na ordem do docs/05-motor-de-ia.md
//
//   texto → separar mensagens → pré-filtro → IA (em lotes) → validar
//         → (se a IA falhar: motor local) → repetidos → resposta
//
// A resposta também traz as mensagens que ficaram de fora ("ignoradas"), com o
// motivo, para a pessoa conferir. E existe o modo "é anúncio" (forcarAnuncio):
// a pessoa marca uma mensagem ignorada e a função monta o card dela.
//
// Não usa nada do Deno nem do Supabase: dá para testar no Node.
// Quem fala com a internet e com o banco é o index.ts.
// =============================================================================

import { separarMensagens, type Mensagem } from './separar-mensagens.ts'
import { rascunhoLocal, valeMandarParaIA, normalizarTelefone, type Rascunho } from './motor-local.ts'
import { validarItem } from './validar.ts'
import { marcarRepetidos, type AnuncioRecente, type RascunhoFinal } from './duplicados.ts'
import { chamarIA, type ConfigIA } from './chamar-ia.ts'
import { VERSAO_PROMPT } from './prompt.ts'

export const LIMITE_DE_CARACTERES = 8000 // doc 05: para não estourar o custo
const MENSAGENS_POR_LOTE = 20            // lotes pequenos cabem no limite por minuto do plano grátis
const MAXIMO_DE_IGNORADAS = 300          // a lista que volta para a tela (o total continua no resumo)

// Uma mensagem que não virou anúncio.
// motivo: 'conversa' = o pré-filtro viu que é conversa comum (nem foi para a IA)
//         'ia'       = a IA leu e achou que não é anúncio
export type Ignorada = { indice: number; texto: string; motivo: 'conversa' | 'ia'; nome_no_grupo?: string | null }

export type Opcoes = {
  forcarAnuncio?: boolean // true = o texto inteiro é UM anúncio que a pessoa marcou ("É anúncio")
  // true = modo convites (só moderador): cada item volta com quem postou no grupo,
  // para o ISAC convidar o dono. O nome nunca vai para a IA.
  incluirAutor?: boolean
}

// Quem postou a mensagem, para o convite (modo convites).
//   nome_no_grupo: como a pessoa aparece no grupo ("Marcone", "+55 81 97777-0000")
//   telefone_do_autor: quando o "nome" é um telefone (pessoa sem nome no WhatsApp)
export type Autor = { nome_no_grupo: string | null; telefone_do_autor: string | null }

// Monta o autor de uma mensagem. Recebe o nome como veio no .txt (ou undefined).
function montarAutor(nome: string | undefined): Autor {
  if (!nome) return { nome_no_grupo: null, telefone_do_autor: null }
  const pareceTelefone = /^\+?[\d\s().-]{10,20}$/.test(nome)
  return {
    nome_no_grupo: nome.slice(0, 60),
    telefone_do_autor: pareceTelefone ? normalizarTelefone(nome) : null,
  }
}

// Por que a IA não foi usada (só um código, nunca detalhes da conta ou do texto):
//   http_401, http_429... → a IA respondeu com esse erro (401/403 = chave recusada, 429 = limite)
//   tempo_esgotado        → a IA demorou mais de 25 s
//   resposta_invalida     → a IA respondeu, mas não no formato combinado
//   sem_conexao           → não deu para falar com a IA
export type MotivoLocal = string | null

// Transforma o erro da chamada da IA num código curto para a tela.
// Recebe o erro. Devolve o código.
export function motivoDoErro(erro: unknown): string {
  const mensagem = String((erro as Error)?.message || '')
  const codigo = mensagem.match(/erro (\d{3})/)
  if (codigo) return `http_${codigo[1]}`
  if ((erro as Error)?.name === 'AbortError' || /abort/i.test(mensagem)) return 'tempo_esgotado'
  if (/JSON|itens/.test(mensagem)) return 'resposta_invalida'
  return 'sem_conexao'
}

export type Resultado = {
  versao_prompt: string
  fonte: 'ia' | 'local' | 'misto'   // de onde vieram os rascunhos (a tela pode avisar "IA indisponível")
  motivo_local: MotivoLocal         // quando algum lote não usou a IA, o porquê (veja acima)
  resumo: {
    mensagens_lidas: number   // os contadores da tela Processando
    anuncios: number
    para_revisar: number      // com alerta
    ignoradas: number         // conversa comum, perguntas
  }
  itens: (RascunhoFinal & { texto_original: string } & Partial<Autor>)[]
  ignoradas: Ignorada[]       // até 300; o total está em resumo.ignoradas
}

// Divide uma lista em pedaços de "tamanho" itens.
function emLotes<T>(lista: T[], tamanho: number): T[][] {
  const lotes: T[][] = []
  for (let i = 0; i < lista.length; i += tamanho) lotes.push(lista.slice(i, i + tamanho))
  return lotes
}

// Analisa um lote: tenta a IA; se falhar, usa o motor local.
async function analisarLote(
  lote: Mensagem[],
  configIA: ConfigIA | null,
): Promise<{ rascunhos: Rascunho[]; usouIA: boolean; motivo?: string }> {
  let motivo: string | undefined
  if (configIA) {
    try {
      const itens = await chamarIA(lote, configIA)
      const rascunhos: Rascunho[] = []
      for (const mensagem of lote) {
        const item = itens.find((possivel) => Number(possivel?.indice) === mensagem.indice)
        const validado = item ? validarItem(item, mensagem.texto, mensagem.indice) : null
        if (validado) rascunhos.push(validado)
      }
      return { rascunhos, usouIA: true }
    } catch (erro) {
      // Só o motivo, nunca o conteúdo das mensagens (LGPD)
      console.warn('IA indisponível, usando o motor local:', (erro as Error).message)
      motivo = motivoDoErro(erro)
    }
  }

  const rascunhos = lote.map((mensagem) => rascunhoLocal(mensagem.indice, mensagem.texto)).filter((r) => r.eh_anuncio)
  return { rascunhos, usouIA: false, motivo }
}

// Modo "é anúncio": a pessoa garantiu que a mensagem é um anúncio.
// Recebe a mensagem e a configuração da IA.
// Devolve os rascunhos. Se nem a IA nem o motor local acharem anúncio, devolve
// um rascunho do motor local mesmo assim, com confiança baixa ("confira tudo").
async function analisarForcado(mensagem: Mensagem, configIA: ConfigIA | null) {
  const resultado = await analisarLote([mensagem], configIA)
  if (resultado.rascunhos.length > 0) return resultado

  const rascunho = { ...rascunhoLocal(mensagem.indice, mensagem.texto), eh_anuncio: true, confianca: 0.3 }
  return { rascunhos: [rascunho], usouIA: resultado.usouIA }
}

// Monta a lista das mensagens que ficaram de fora, com o motivo.
// Recebe todas as mensagens, os índices que foram para a IA e os que viraram anúncio.
// Devolve no máximo MAXIMO_DE_IGNORADAS itens (o texto já vem sem nomes, e-mail e CPF).
function listarIgnoradas(mensagens: Mensagem[], foramParaIA: Set<number>, viraramAnuncio: Set<number>, incluirAutor: boolean): Ignorada[] {
  return mensagens
    .filter((mensagem) => !viraramAnuncio.has(mensagem.indice))
    .slice(0, MAXIMO_DE_IGNORADAS)
    .map((mensagem) => {
      const ignorada: Ignorada = {
        indice: mensagem.indice,
        texto: mensagem.texto.slice(0, 1000),
        motivo: foramParaIA.has(mensagem.indice) ? 'ia' : 'conversa',
      }
      if (incluirAutor) ignorada.nome_no_grupo = montarAutor(mensagem.autor).nome_no_grupo
      return ignorada
    })
}

// Função principal.
// Recebe o texto, a configuração da IA (null = só motor local), os anúncios recentes da pessoa
// e as opções (forcarAnuncio).
export async function processarTexto(
  texto: string,
  configIA: ConfigIA | null,
  recentes: AnuncioRecente[] = [],
  opcoes: Opcoes = {},
): Promise<Resultado> {
  const limitado = texto.slice(0, LIMITE_DE_CARACTERES)

  // No modo "é anúncio", o texto inteiro é uma mensagem só (mesmo com várias linhas)
  const mensagens: Mensagem[] = opcoes.forcarAnuncio
    ? separarMensagens(limitado.replace(/\r?\n/g, ' ')).slice(0, 1)
    : separarMensagens(limitado, { manterAutor: opcoes.incluirAutor === true })

  // Pré-filtro: conversa comum nem vai para a IA (no modo "é anúncio", tudo vai)
  const candidatas = opcoes.forcarAnuncio ? mensagens : mensagens.filter((mensagem) => valeMandarParaIA(mensagem.texto))

  let usouIA = 0
  let usouLocal = 0
  let motivoLocal: MotivoLocal = null
  const rascunhos: Rascunho[] = []

  // Um lote por vez (não em paralelo), para respeitar o limite por minuto do plano grátis
  for (const lote of emLotes(candidatas, MENSAGENS_POR_LOTE)) {
    const resultado = opcoes.forcarAnuncio ? await analisarForcado(lote[0], configIA) : await analisarLote(lote, configIA)
    rascunhos.push(...resultado.rascunhos)
    if (resultado.usouIA) usouIA++
    else {
      usouLocal++
      motivoLocal = motivoLocal ?? resultado.motivo ?? null
    }
  }

  // Nenhuma mensagem precisou de análise (só conversa ou só fotos): a IA não falhou.
  // Antes isso aparecia como "IA indisponível", o que confundia.
  const semLotes = usouIA === 0 && usouLocal === 0
  let fonte: Resultado['fonte'] = usouIA > 0 && usouLocal > 0 ? 'misto' : usouIA > 0 ? 'ia' : 'local'
  if (semLotes && configIA) fonte = 'ia'

  const mensagemDe = new Map(mensagens.map((mensagem) => [mensagem.indice, mensagem]))
  const itens = marcarRepetidos(rascunhos, recentes).map((item) => ({
    ...item,
    texto_original: mensagemDe.get(item.indice)?.texto ?? '',
    // Modo convites: quem postou (o nome só existe aqui, nunca foi para a IA)
    ...(opcoes.incluirAutor ? montarAutor(mensagemDe.get(item.indice)?.autor) : {}),
  }))

  return {
    versao_prompt: VERSAO_PROMPT,
    fonte,
    motivo_local: motivoLocal,
    resumo: {
      mensagens_lidas: mensagens.length,
      anuncios: itens.filter((item) => !item.repetido_na_conversa).length,
      para_revisar: itens.filter((item) => item.alerta !== null).length,
      ignoradas: mensagens.length - itens.length,
    },
    itens,
    ignoradas: listarIgnoradas(
      mensagens,
      new Set(candidatas.map((mensagem) => mensagem.indice)),
      new Set(itens.map((item) => item.indice)),
      opcoes.incluirAutor === true,
    ),
  }
}
