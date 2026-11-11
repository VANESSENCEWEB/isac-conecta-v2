import { useEffect, useState } from 'react'
import usePrefereMenosMovimento from '../../components/motion/usePrefereMenosMovimento.js'
import { IconeConversa, IconeVerificado } from '../../components/Icones.jsx'
import './CelularConfirmacao.css'

// =============================================================================
// CELULAR DA CONFIRMAÇÃO (aviso "Antes do primeiro anúncio, confirme seu WhatsApp")
// Mostra, em uns 8 segundos, como funciona:
//   1. a mensagem com o código é digitada para o ISAC;
//   2. ela é enviada (✓✓);
//   3. o ISAC responde "Confirmado!";
//   4. aparece o selo "WhatsApp confirmado".
// Depois recomeça. Tudo é exemplo (o código não é de ninguém).
// Acessibilidade: desenho só ilustrativo (aria-hidden) + resumo para leitor de tela;
// botão de pausar; quem pediu menos movimento vê a cena final parada.
// =============================================================================

const PASSO_DIGITANDO = 1
const PASSO_ENVIADA = 2
const PASSO_RESPOSTA = 3
const PASSO_SELO = 4
const ULTIMO_PASSO = 4

// Quanto tempo (ms) fica em cada passo. O último segura a cena final.
const DURACAO = [700, 1400, 1500, 1300, 3600]

// Hook: o relógio da animação (avança e recomeça).
// Recebe se está pausado e se a pessoa pediu menos movimento.
// Devolve o passo atual.
function usePasso(pausado, parado) {
  const [passo, setPasso] = useState(0)

  useEffect(() => {
    if (parado || pausado) {
      return undefined
    }
    const relogio = window.setTimeout(() => {
      setPasso((atual) => (atual >= ULTIMO_PASSO ? 0 : atual + 1))
    }, DURACAO[passo])
    return () => window.clearTimeout(relogio)
  }, [passo, pausado, parado])

  return parado ? ULTIMO_PASSO : passo
}

// Classe de algo que aparece a partir de um passo.
// Recebe a classe base (uma só), classes extras, o passo atual e o passo em que aparece.
// Devolve o texto da classe (a base + "--visivel" quando já chegou a hora).
function aparece(base, passo, aPartirDe, extras = '') {
  const classes = [base, extras]
  if (passo >= aPartirDe) classes.push(`${base}--visivel`)
  return classes.filter(Boolean).join(' ')
}

// O celular com a conversa e o selo. Não recebe propriedades.
export default function CelularConfirmacao() {
  const parado = usePrefereMenosMovimento()
  const [pausado, setPausado] = useState(false)
  const passo = usePasso(pausado, parado)

  return (
    <figure className="cel-conf">
      <figcaption className="cel-conf__resumo">
        Você manda o código pelo WhatsApp para o ISAC, a equipe confere e o seu número fica confirmado.
      </figcaption>

      <div className="cel-conf__palco" aria-hidden="true">
        <div className="cel-conf__aparelho">
          <div className="cel-conf__topo">
            <span className="cel-conf__foto">
              <IconeConversa />
            </span>
            <span>
              <strong>ISAC Conecta</strong>
              <small>WhatsApp do Instituto</small>
            </span>
          </div>

          <div className="cel-conf__conversa">
            <p className={aparece('cel-conf__balao', passo, PASSO_ENVIADA, 'cel-conf__balao--minha')}>
              Olá, ISAC! Quero confirmar meu WhatsApp. Meu código é <strong>482913</strong>.
              <span className="cel-conf__hora">
                09:41 <span className="cel-conf__vistos">✓✓</span>
              </span>
            </p>
            <p className={aparece('cel-conf__balao', passo, PASSO_RESPOSTA)}>
              Confirmado! ✅ Agora você já pode anunciar no ISAC Conecta.
              <span className="cel-conf__hora">09:52</span>
            </p>
          </div>

          {/* Campo de digitar: o texto "cresce" no passo 1 e some quando a mensagem é enviada. */}
          <div className="cel-conf__digitar">
            <span className={passo === PASSO_DIGITANDO ? 'cel-conf__texto cel-conf__texto--digitando' : 'cel-conf__texto'}>
              Meu código é 482913
            </span>
            <span className="cel-conf__enviar">
              <svg viewBox="0 0 20 20">
                <path d="M3.5 10 16 4.5 12.2 16l-2.6-4.6L3.5 10Z" fill="currentColor" />
              </svg>
            </span>
          </div>
        </div>

        <div className={aparece('cel-conf__selo', passo, PASSO_SELO)}>
          <span className="cel-conf__selo-icone">
            <IconeVerificado />
          </span>
          <span>
            <strong>WhatsApp confirmado</strong>
            <small>Pronto para anunciar</small>
          </span>
        </div>
      </div>

      {parado ? null : (
        <button
          type="button"
          className="cel-conf__pausar"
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
