import { useEffect, useState } from 'react'
import { prefereMenosMovimento } from '../../utils/topoDoInicio.js'
import './GuiaExportar.css'

// =============================================================================
// GUIA "COMO EXPORTAR A CONVERSA DO WHATSAPP"
// Fica no começo do passo 1, porque muita gente não sabe tirar a conversa do WhatsApp.
// Passo a passo curto, com um ícone grande em cada passo e abas Android / iPhone.
// No celular dá para fechar ("Já sei fazer"), e o app lembra disso neste aparelho.
// No computador ele fica sempre aberto, na coluna do lado.
// =============================================================================

// Chave do navegador que lembra o "Já sei fazer".
const CHAVE_FECHADO = 'isac:guia-exportar-fechado'

// Quanto tempo cada passo fica "aceso" antes de passar para o próximo (milissegundos).
const TEMPO_DE_CADA_PASSO = 3000

// Os ícones de cada passo (desenhos simples; a cor vem do CSS).
const ICONES = {
  conversa: (
    <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6A2.5 2.5 0 0 1 16.5 15H10l-4 3.5V15h-.5A2.5 2.5 0 0 1 3 12.5v-6Z" />
  ),
  menu: (
    <>
      <circle cx="12" cy="5.5" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="12" cy="18.5" r="1.6" />
    </>
  ),
  nome: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19c1-3.5 3.8-5 7-5s6 1.5 7 5" />
    </>
  ),
  exportar: (
    <>
      <path d="M12 15V4M8 8l4-4 4 4" />
      <path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
    </>
  ),
  semMidia: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2.5" />
      <path d="m4 15 4.5-4 4 3.5 3-2.5L20 15" />
      <path d="M3 3l18 18" />
    </>
  ),
  importar: (
    <>
      <path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5Z" />
      <path d="M14 3.5V8h4M12 11v6M9.5 14.5 12 17l2.5-2.5" />
    </>
  ),
}

// Os passos de cada aparelho. "destaque" é o texto que aparece no botão do WhatsApp.
const PASSOS = {
  android: [
    { icone: 'conversa', texto: 'Abra o', destaque: 'grupo do bairro', resto: 'no WhatsApp.' },
    { icone: 'menu', texto: 'Toque nos', destaque: '⋮ três pontinhos', resto: 'e depois em Mais.' },
    { icone: 'exportar', texto: 'Toque em', destaque: 'Exportar conversa', resto: '.' },
    { icone: 'semMidia', texto: 'Escolha', destaque: 'Sem mídia', resto: '(fica mais leve).' },
    { icone: 'importar', texto: 'Salve o arquivo e toque em', destaque: 'Importar conversa (.txt)', resto: 'aqui.' },
  ],
  iphone: [
    { icone: 'conversa', texto: 'Abra o', destaque: 'grupo do bairro', resto: 'no WhatsApp.' },
    { icone: 'nome', texto: 'Toque no', destaque: 'nome do grupo', resto: 'lá em cima.' },
    { icone: 'exportar', texto: 'Role até o fim e toque em', destaque: 'Exportar conversa', resto: '.' },
    { icone: 'semMidia', texto: 'Escolha', destaque: 'Sem mídia', resto: '(fica mais leve).' },
    { icone: 'importar', texto: 'Toque em', destaque: 'Salvar em Arquivos', resto: 'e depois em Importar conversa (.txt) aqui.' },
  ],
}

// Adivinha o aparelho para abrir na aba certa (a pessoa pode trocar).
// Não recebe argumentos.
// Devolve 'iphone' ou 'android'.
function aparelhoProvavel() {
  const agente = typeof navigator === 'undefined' ? '' : navigator.userAgent
  return /iPhone|iPad|Macintosh/i.test(agente) ? 'iphone' : 'android'
}

// Lê no navegador se a pessoa já fechou o guia.
// Não recebe argumentos.
// Devolve true ou false. Se o navegador bloquear o armazenamento, mostra o guia aberto.
function guiaFechado() {
  try {
    return window.localStorage.getItem(CHAVE_FECHADO) === '1'
  } catch {
    return false
  }
}

// Um passo do guia: número, ícone e o texto com a palavra do botão em destaque.
// Recebe o passo, a posição e se ele está "aceso" agora (o passo da vez na animação).
// Devolve o item da lista.
function Passo({ passo, posicao, aceso }) {
  return (
    <li className={aceso ? 'guia-exportar__passo guia-exportar__passo--aceso' : 'guia-exportar__passo'}>
      <span className="guia-exportar__icone" aria-hidden="true">
        <svg viewBox="0 0 24 24">{ICONES[passo.icone]}</svg>
        <span className="guia-exportar__numero">{posicao + 1}</span>
      </span>
      <span className="guia-exportar__texto">
        {passo.texto} <strong>{passo.destaque}</strong>
        {/* Sem espaço antes do ponto final ("Exportar conversa.") */}
        {passo.resto.startsWith('.') ? passo.resto : ` ${passo.resto}`}
      </span>
    </li>
  )
}

// O guia completo.
// Não recebe propriedades.
// Devolve o quadro com as abas e os passos.
export default function GuiaExportar() {
  const [aparelho, setAparelho] = useState(aparelhoProvavel)
  const [fechado, setFechado] = useState(guiaFechado)
  const [parado] = useState(prefereMenosMovimento) // "reduzir movimento" ligado: nada acende sozinho
  const [emCima, setEmCima] = useState(false) // mouse ou foco no guia: a animação espera
  const [aceso, setAceso] = useState(0) // qual passo está aceso (0 a 4)
  const total = PASSOS[aparelho].length
  const animando = !parado && !fechado && !emCima

  // Acende um passo de cada vez: 1, 2, 3, 4, 5... e recomeça.
  // Para quando o guia está fechado, quando o mouse ou o teclado estão nele,
  // e para quem pediu menos movimento.
  useEffect(() => {
    if (!animando) {
      return undefined
    }

    const relogio = window.setTimeout(() => setAceso((atual) => (atual + 1) % total), TEMPO_DE_CADA_PASSO)
    return () => window.clearTimeout(relogio)
  }, [animando, aceso, total])

  // Troca de aba (Android / iPhone) e recomeça a sequência do passo 1.
  // Recebe o aparelho escolhido.
  // Não devolve valor.
  function trocarAparelho(novo) {
    setAparelho(novo)
    setAceso(0)
  }

  // Abre ou fecha o guia (no celular) e lembra a escolha neste aparelho.
  // Não recebe argumentos.
  // Não devolve valor.
  function alternar() {
    const novo = !fechado
    setFechado(novo)

    try {
      window.localStorage.setItem(CHAVE_FECHADO, novo ? '1' : '0')
    } catch {
      // Sem armazenamento (aba anônima): a escolha vale só nesta visita.
    }
  }

  return (
    <section className={fechado ? 'guia-exportar guia-exportar--fechado' : 'guia-exportar'} aria-labelledby="titulo-guia-exportar">
      <div className="guia-exportar__topo">
        <span className="guia-exportar__selo" aria-hidden="true">
          <svg viewBox="0 0 24 24">{ICONES.exportar}</svg>
        </span>
        <h2 id="titulo-guia-exportar">Como tirar a conversa do WhatsApp</h2>
        <button type="button" className="guia-exportar__alternar" aria-expanded={!fechado} onClick={alternar}>
          {fechado ? 'Ver o passo a passo' : 'Já sei fazer'}
        </button>
      </div>

      <div className="guia-exportar__corpo">
        <div className="guia-exportar__abas" role="tablist" aria-label="Qual é o seu celular?">
          {[
            { id: 'android', nome: 'Android' },
            { id: 'iphone', nome: 'iPhone' },
          ].map((aba) => (
            <button
              key={aba.id}
              type="button"
              role="tab"
              id={`aba-guia-${aba.id}`}
              aria-selected={aparelho === aba.id}
              aria-controls="passos-guia-exportar"
              className={aparelho === aba.id ? 'guia-exportar__aba guia-exportar__aba--ativa' : 'guia-exportar__aba'}
              onClick={() => trocarAparelho(aba.id)}
            >
              {aba.nome}
            </button>
          ))}
        </div>

        <ol
          id="passos-guia-exportar"
          className="guia-exportar__passos"
          role="tabpanel"
          aria-labelledby={`aba-guia-${aparelho}`}
          onMouseEnter={() => setEmCima(true)}
          onMouseLeave={() => setEmCima(false)}
        >
          {PASSOS[aparelho].map((passo, posicao) => (
            <Passo key={`${aparelho}-${posicao}`} passo={passo} posicao={posicao} aceso={!parado && posicao === aceso} />
          ))}
        </ol>

        <p className="guia-exportar__dica">
          Não quer importar? Tudo bem: <strong>copie e cole</strong> a sua mensagem no campo.
        </p>
      </div>
    </section>
  )
}
