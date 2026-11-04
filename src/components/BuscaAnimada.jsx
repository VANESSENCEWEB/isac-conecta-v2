import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import usePrefereMenosMovimento from './motion/usePrefereMenosMovimento.js'
import { IconeBusca, IconeFiltro } from './Icones.jsx'
import { linkDaBuscaDoTopo } from '../utils/topoDoInicio.js'
import { PALAVRAS_DA_BUSCA, PASSO_INICIAL, proximoPasso, textoDoPasso } from '../utils/digitacao.js'
import './BuscaAnimada.css'

// Faz a palavra "digitar e apagar" sozinha, num relógio.
// Recebe se a animação está ligada.
// Devolve o pedaço da palavra que aparece agora (ex.: "serv").
function useDigitacao(ligada) {
  const [passo, setPasso] = useState(PASSO_INICIAL)

  // A cada passo, agenda o seguinte. Desligada, não agenda nada.
  // As dependências são o passo e se está ligada.
  useEffect(() => {
    if (!ligada) {
      return undefined
    }

    const { passo: seguinte, espera } = proximoPasso(passo)
    const relogio = window.setTimeout(() => setPasso(seguinte), espera)
    return () => window.clearTimeout(relogio)
  }, [passo, ligada])

  return textoDoPasso(passo)
}

// Busca da página inicial no celular, como no Figma ("Campo de busca · animado").
// Fica dentro do cabeçalho fixo (Cabecalho, variante "inicio"), então não sai da tela ao rolar.
//   • enquanto está vazia, mostra "Buscar produtos", "Buscar imóveis"… sendo digitado;
//   • a borda é dourada e fica mais forte (com brilho) ao passar o mouse ou focar;
//   • o botão verde de Filtros fica dentro da pílula.
// Enviar leva para a vitrine com a busca (/vitrine?q=...).
// Para quem pediu menos movimento, a dica fica parada: "Buscar produtos, serviços, imóveis…".
// Não recebe propriedades.
// Devolve o formulário.
export default function BuscaAnimada() {
  const navigate = useNavigate()
  const parado = usePrefereMenosMovimento()
  const [texto, setTexto] = useState('')
  const [focado, setFocado] = useState(false)
  const mostrarDica = !texto && !focado
  const palavra = useDigitacao(mostrarDica && !parado)

  // Vai para a vitrine com o que a pessoa escreveu.
  // Recebe o evento de envio.
  // Não devolve valor.
  function buscar(evento) {
    evento.preventDefault()
    navigate(linkDaBuscaDoTopo({ texto }))
  }

  return (
    <form className="busca-animada" role="search" onSubmit={buscar}>
      <label className="busca-animada__campo">
        <span className="busca-animada__icone" aria-hidden="true">
          <IconeBusca />
        </span>
        <span className="busca-animada__rotulo">Buscar no bairro</span>
        <input
          type="search"
          value={texto}
          maxLength={80}
          enterKeyHint="search"
          autoComplete="off"
          onChange={(evento) => setTexto(evento.target.value)}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
        />
        {mostrarDica ? (
          <span className="busca-animada__dica" aria-hidden="true">
            Buscar{' '}
            {parado ? (
              <strong>{PALAVRAS_DA_BUSCA.slice(0, 3).join(', ')}…</strong>
            ) : (
              <>
                <strong>{palavra}</strong>
                <span className="busca-animada__cursor" />
              </>
            )}
          </span>
        ) : null}
      </label>
      <button className="busca-animada__filtros" type="button" aria-label="Abrir filtros" onClick={() => navigate('/buscar')}>
        <IconeFiltro />
      </button>
    </form>
  )
}
