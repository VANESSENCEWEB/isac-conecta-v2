import { useEffect, useState } from 'react'
import usePrefereMenosMovimento from '../../components/motion/usePrefereMenosMovimento.js'
import './CelularDoGrupo.css'

// =============================================================================
// CELULAR DO GRUPO (tela "Entre para publicar")
// Conta, em uns 12 segundos, por que vale anunciar no ISAC Conecta:
//   1. as mensagens chegam no grupo do bairro;
//   2. chega o SEU anúncio (borda terracota);
//   3. aparece o aviso "Some da tela em minutos";
//   4. chegam mais mensagens e empurram o seu anúncio para fora da tela;
//   5. entra o cartão "No ar no ISAC Conecta": lá ele fica.
// Depois recomeça. Tudo é fictício (nomes, bairros e telefone de exemplo).
//
// Acessibilidade:
//   • o desenho é só ilustração (aria-hidden); quem usa leitor de tela ouve o resumo
//     escrito no parágrafo escondido;
//   • botão de pausar (animação que dura mais de 5 segundos precisa de pausa, WCAG 2.2.2);
//   • quem pediu menos movimento vê a cena final parada, sem o botão.
// =============================================================================

// As mensagens do grupo, na ordem. "passo" = em que passo da animação ela aparece.
// "minha: true" é o anúncio da pessoa (o que vai sumir no meio da conversa).
const MENSAGENS = [
  { id: 'bomdia', autor: 'Vizinha', texto: 'Bom dia, grupo! ☀️', hora: '07:58', passo: 1 },
  { id: 'eletricista', autor: 'Vizinho', texto: 'Alguém indica eletricista no Centro?', hora: '07:59', passo: 2 },
  { id: 'audio', audio: true, hora: '08:01', passo: 3 },
  {
    id: 'meu-anuncio',
    autor: 'Você',
    texto: 'Apartamento para temporada em Gaibu, 2 quartos, mobiliado, R$ 250 a diária. Chama no zap 81 9••••-••••',
    hora: '08:06',
    passo: 4,
    minha: true,
  },
  { id: 'bolo', autor: 'Vizinha', texto: 'Quem tem bolo de pote hoje?', hora: '08:07', passo: 6 },
  { id: 'gas', autor: 'Vizinho', texto: 'O gás já passou na rua 5?', hora: '08:08', passo: 6 },
  { id: 'kkk', autor: 'Vizinha', texto: 'kkkkkk verdade', hora: '08:09', passo: 7 },
  { id: 'onibus', autor: 'Vizinho', texto: 'Ônibus atrasado de novo 😩', hora: '08:10', passo: 7 },
  { id: 'chuva', autor: 'Vizinha', texto: 'Vai chover hoje? Alguém viu a previsão?', hora: '08:11', passo: 7 },
]

// Quando aparecem os dois avisos que ficam por cima do celular.
const PASSO_DO_AVISO = 5 // "Some da tela em minutos"
const PASSO_DO_CARTAO = 8 // "No ar no ISAC Conecta"
const ULTIMO_PASSO = 8

// Quanto tempo (ms) a animação fica em cada passo antes de ir para o próximo.
// O último passo segura a cena final antes de recomeçar.
const DURACAO = [500, 900, 900, 900, 1500, 1600, 1100, 1300, 5000]

// Uma mensagem do grupo. Ela fica numa "vaga" que cresce quando a mensagem chega,
// empurrando as de cima com suavidade (em vez de a conversa dar um pulo).
// Recebe a mensagem e se ela já chegou.
// Devolve a vaga com o balão.
function Mensagem({ mensagem, chegou }) {
  const classes = ['grupo-cel__vaga']
  if (chegou) classes.push('grupo-cel__vaga--chegou')

  const balao = ['grupo-cel__balao']
  if (mensagem.minha) balao.push('grupo-cel__balao--minha')

  return (
    <div className={classes.join(' ')}>
      <div className="grupo-cel__vaga-dentro">
        <div className={balao.join(' ')}>
          {mensagem.audio ? (
            <span className="grupo-cel__audio">
              <span className="grupo-cel__play">▶</span>
              <span className="grupo-cel__onda" />
              <span className="grupo-cel__hora">0:42</span>
            </span>
          ) : (
            <>
              <span className="grupo-cel__autor">{mensagem.autor}</span>
              <span className="grupo-cel__texto">{mensagem.texto}</span>
              <span className="grupo-cel__hora">{mensagem.hora}</span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// Hook: o relógio da animação. Avança um passo de cada vez e recomeça no fim.
// Recebe se está pausado e se a pessoa pediu menos movimento.
// Devolve o passo atual (0 a ULTIMO_PASSO).
function usePassoDaAnimacao(pausado, parado) {
  const [passo, setPasso] = useState(0)

  useEffect(() => {
    // Menos movimento ou pausado: não agenda o próximo passo.
    if (parado || pausado) {
      return undefined
    }

    const relogio = window.setTimeout(() => {
      setPasso((atual) => (atual >= ULTIMO_PASSO ? 0 : atual + 1))
    }, DURACAO[passo])

    return () => window.clearTimeout(relogio)
  }, [passo, pausado, parado])

  // Menos movimento: mostra direto a cena final (calculado aqui, sem mudar o estado).
  return parado ? ULTIMO_PASSO : passo
}

// O celular com o grupo do bairro, os avisos por cima e o botão de pausar.
// Não recebe propriedades.
// Devolve a ilustração animada.
export default function CelularDoGrupo() {
  const parado = usePrefereMenosMovimento()
  const [pausado, setPausado] = useState(false)
  const passo = usePassoDaAnimacao(pausado, parado)

  return (
    <figure className="grupo-cel">
      {/* Resumo para leitor de tela (o desenho é só ilustração). */}
      <figcaption className="grupo-cel__resumo">
        No grupo do bairro, o seu anúncio é empurrado pelas outras mensagens e some da tela em minutos.
        No ISAC Conecta ele fica no ar até você encerrar.
      </figcaption>

      <div className="grupo-cel__palco" aria-hidden="true">
        <div className="grupo-cel__aparelho">
          <div className="grupo-cel__topo">
            <span className="grupo-cel__foto-grupo">
              <svg viewBox="0 0 24 24">
                <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1v-8Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </span>
            <span>
              <strong>Vizinhos do Cabo</strong>
              <small>grupo do bairro</small>
            </span>
          </div>

          <div className="grupo-cel__conversa">
            {MENSAGENS.map((mensagem) => (
              <Mensagem key={mensagem.id} mensagem={mensagem} chegou={passo >= mensagem.passo} />
            ))}
          </div>
        </div>

        <p className={passo >= PASSO_DO_AVISO ? 'grupo-cel__aviso grupo-cel__aviso--visivel' : 'grupo-cel__aviso'}>
          <svg viewBox="0 0 20 20">
            <circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M10 6v4.2l2.6 1.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Some da tela em minutos
        </p>

        <div className={passo >= PASSO_DO_CARTAO ? 'grupo-cel__isac grupo-cel__isac--visivel' : 'grupo-cel__isac'}>
          <span className="grupo-cel__isac-selo">
            <svg viewBox="0 0 20 20">
              <path d="m5 10.5 3.2 3.2L15 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            No ar no ISAC Conecta
          </span>
          <strong>Apartamento para temporada</strong>
          <span className="grupo-cel__isac-preco">R$ 250 / diária</span>
          <span className="grupo-cel__isac-info">Gaibu · fica no ar até você encerrar</span>
        </div>
      </div>

      {parado ? null : (
        <button
          type="button"
          className="grupo-cel__pausar"
          aria-pressed={pausado}
          aria-label={pausado ? 'Continuar animação' : 'Pausar animação'}
          onClick={() => setPausado((atual) => !atual)}
        >
          {pausado ? (
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7 5.5v9l7.5-4.5L7 5.5Z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7.5 5.5v9M12.5 5.5v9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          )}
        </button>
      )}
    </figure>
  )
}
