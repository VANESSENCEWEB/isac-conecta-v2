import { useEffect, useState } from 'react'
import ProcessandoIA from '../ProcessandoIA.jsx'
import { RESPOSTA_DE_EXEMPLO, RESPOSTA_PLANO_B, RESPOSTA_SEM_ANUNCIOS, conferirDeMentira } from './respostaDeExemplo.js'
import './demo.css'

// =============================================================================
// PÁGINA DE DEMONSTRAÇÃO DO MOTION (só no desenvolvimento)
// Abra: npm run dev → http://localhost:5173/demo-motion.html
// Não usa login nem a função de verdade: simula a resposta, para testar a
// animação em todos os casos (rápida, lenta, plano B, erro, sem anúncios).
// =============================================================================

const CENARIOS = {
  rapida: { nome: 'IA responde em 1 s', espera: 1000, resposta: RESPOSTA_DE_EXEMPLO },
  lenta: { nome: 'IA demora 6 s', espera: 6000, resposta: RESPOSTA_DE_EXEMPLO },
  local: { nome: 'IA fora do ar (plano B)', espera: 1200, resposta: RESPOSTA_PLANO_B },
  vazio: { nome: 'Conversa sem anúncios', espera: 1200, resposta: RESPOSTA_SEM_ANUNCIOS },
  erro: { nome: 'Erro de conexão', espera: 1500, erro: 'Sem conexão. Verifique a internet e tente de novo.' },
}

// Lê o cenário escolhido no endereço (?cenario=lenta), para dar para abrir direto.
// Não recebe argumentos.
// Devolve a chave do cenário, ou "rapida".
function cenarioDoEndereco() {
  const chave = new URLSearchParams(window.location.search).get('cenario')
  return CENARIOS[chave] ? chave : 'rapida'
}

// Finge ser a função classificar-anuncio: espera o tempo do cenário e "responde".
// Recebe o cenário e as ações da tela.
// Devolve a tela Processando. Cada rodada é um componente novo (key), então
// o estado sempre começa vazio, como numa chamada de verdade.
function SimulacaoDaFuncao({ cenario, onAviso, onRodarDeNovo }) {
  const [resultado, setResultado] = useState(null)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    const escolhido = CENARIOS[cenario]
    const relogio = window.setTimeout(() => {
      if (escolhido.erro) setErro(escolhido.erro)
      else setResultado(escolhido.resposta)
    }, escolhido.espera)
    return () => window.clearTimeout(relogio)
  }, [cenario])

  return (
    <ProcessandoIA
      resultado={resultado}
      erro={erro}
      onRevisar={(r) => onAviso(`Iria para a Revisão com ${r.itens.length} anúncios.`)}
      onCancelar={() => onAviso('Iria voltar para o passo 1.')}
      onTentarDeNovo={onRodarDeNovo}
      aoConferirIgnorada={conferirDeMentira}
    />
  )
}

// A página: os botões de cenário em cima e a tela Processando embaixo.
// Não recebe propriedades.
// Devolve a página de demonstração.
export default function Demo() {
  const [cenario, setCenario] = useState(cenarioDoEndereco)
  const [rodada, setRodada] = useState(0) // muda a cada "rodar de novo"
  const [aviso, setAviso] = useState('')

  // Escolhe um cenário e começa do zero.
  // Recebe a chave do cenário.
  // Não devolve valor.
  function rodar(chave) {
    setCenario(chave)
    setRodada((r) => r + 1)
    setAviso('')
  }

  return (
    <main className="demo">
      <header className="demo__topo">
        <p className="demo__rotulo">Demonstração · motion da IA</p>
        <div className="demo__cenarios" role="group" aria-label="Escolher cenário">
          {Object.entries(CENARIOS).map(([chave, { nome }]) => (
            <button key={chave} type="button" aria-pressed={cenario === chave} onClick={() => rodar(chave)}>
              {nome}
            </button>
          ))}
        </div>
        {aviso ? <p className="demo__aviso" role="status">{aviso}</p> : null}
      </header>

      <div className="demo__passo">
        <span>← Publicar anúncio</span>
        <span>Passo 2 de 3</span>
      </div>

      <SimulacaoDaFuncao key={rodada} cenario={cenario} onAviso={setAviso} onRodarDeNovo={() => rodar(cenario)} />
    </main>
  )
}
