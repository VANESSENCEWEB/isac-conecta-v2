import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import usePrefereMenosMovimento from './motion/usePrefereMenosMovimento.js'
import { IconeBusca, IconeFiltro } from './Icones.jsx'
import { listarBairros } from '../services/anuncios.js'
import { linkDaVitrine } from '../utils/topoDoInicio.js'
import FolhaFiltros from './FolhaFiltros.jsx'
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
//   • o botão verde de Filtros fica dentro da pílula e abre a folha de Filtros (FolhaFiltros).
// Enviar leva para a vitrine com a busca (/vitrine?q=...); a folha leva com os filtros também.
// Para quem pediu menos movimento, a dica fica parada: "Buscar produtos, serviços, imóveis…".
//
// Funciona de dois jeitos:
//   • sozinha (página inicial): guarda o texto e abre a própria folha de Filtros;
//   • ligada à página (vitrine e demais telas): recebe o texto (valor), avisa cada letra
//     digitada (onMudar) e o botão de Filtros chama a função da página (onFiltros).
// Recebe (todas opcionais): valor, onMudar e onFiltros.
// Devolve o formulário.
export default function BuscaAnimada({ valor, onMudar, onFiltros }) {
  const navigate = useNavigate()
  const parado = usePrefereMenosMovimento()
  const daPagina = typeof onMudar === 'function' // a página cuida do texto
  const [textoProprio, setTextoProprio] = useState('')
  const texto = daPagina ? valor || '' : textoProprio
  const setTexto = daPagina ? onMudar : setTextoProprio
  const [focado, setFocado] = useState(false)
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [bairros, setBairros] = useState([])
  const mostrarDica = !texto && !focado
  const palavra = useDigitacao(mostrarDica && !parado)

  // Quando a folha de Filtros abre, busca os bairros que têm anúncio (uma vez só).
  useEffect(() => {
    if (!filtrosAbertos || bairros.length) {
      return undefined
    }

    let viva = true
    listarBairros().then((resultado) => {
      if (viva) {
        setBairros(resultado.bairros || [])
      }
    })

    return () => {
      viva = false
    }
  }, [filtrosAbertos, bairros.length])

  // Fecha a folha sem mudar nada. (useCallback: a função é a mesma a cada desenho.)
  const fecharFiltros = useCallback(() => setFiltrosAbertos(false), [])

  // Vai para a vitrine com o que a pessoa escreveu.
  // Quando a busca está ligada à página, a própria página já filtra enquanto a pessoa digita.
  // Recebe o evento de envio.
  // Não devolve valor.
  function buscar(evento) {
    evento.preventDefault()
    if (!daPagina) {
      navigate(linkDaVitrine({ texto }))
    }
  }

  // O botão de Filtros: abre a folha da página, ou a própria folha.
  // Não recebe argumentos. Não devolve valor.
  function abrirFiltros() {
    if (typeof onFiltros === 'function') {
      onFiltros()
    } else {
      setFiltrosAbertos(true)
    }
  }

  // Vai para a vitrine com a palavra-chave e os filtros escolhidos na folha.
  // Recebe { busca, categoria, bairro, ordem }.
  // Não devolve valor.
  function aplicarFiltros({ busca, ...filtros }) {
    setFiltrosAbertos(false)
    setTexto(busca)
    navigate(linkDaVitrine({ texto: busca, ...filtros }))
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
      <button
        className="busca-animada__filtros"
        type="button"
        aria-label="Abrir filtros"
        aria-haspopup="dialog"
        onClick={abrirFiltros}
      >
        <IconeFiltro />
      </button>

      <FolhaFiltros
        aberto={filtrosAbertos}
        valores={{ busca: texto }}
        bairros={bairros}
        onAplicar={aplicarFiltros}
        onFechar={fecharFiltros}
      />
    </form>
  )
}
