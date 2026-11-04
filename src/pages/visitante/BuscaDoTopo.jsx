import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { IconeBusca, IconePino } from '../../components/Icones.jsx'
import usePrefereMenosMovimento from '../../components/motion/usePrefereMenosMovimento.js'
import useDigitacao from '../../hooks/useDigitacao.js'
import { listarBairros } from '../../services/anuncios.js'
import { PALAVRAS_DA_BUSCA } from '../../utils/digitacao.js'
import { linkDaBuscaDoTopo } from '../../utils/topoDoInicio.js'
import './BuscaDoTopo.css'

// Busca do topo da página inicial no computador:
//   • uma pílula com o campo e o bairro. Enquanto o campo está vazio, aparece
//     "Buscar produtos", "Buscar imóveis"… se digitando sozinho, igual à busca do celular
//     (parado em "Buscar produtos, imóveis, serviços…" para quem pediu menos movimento);
//   • embaixo, o botão "Ver anúncios do meu bairro →" e o link "Anunciar grátis".
// O botão leva para a vitrine já filtrada (/vitrine?q=...&bairro=...).
// Os dois campos são opcionais: sem nada, o botão abre a vitrine inteira.
// Não recebe propriedades.
// Devolve o formulário.
export default function BuscaDoTopo() {
  const navigate = useNavigate()
  const [texto, setTexto] = useState('')
  const [bairro, setBairro] = useState('')
  const [bairros, setBairros] = useState([])
  const [focado, setFocado] = useState(false)
  const parado = usePrefereMenosMovimento()
  const mostrarDica = !texto && !focado
  const palavra = useDigitacao(mostrarDica && !parado)

  // Carrega os bairros que têm anúncio no ar, uma vez só.
  useEffect(() => {
    let viva = true

    listarBairros().then((resultado) => {
      if (viva) {
        setBairros(resultado.bairros)
      }
    })

    return () => {
      viva = false
    }
  }, [])

  // Vai para a vitrine com a busca e o bairro.
  // Recebe o evento de envio do formulário.
  // Não devolve valor.
  function verAnuncios(evento) {
    evento.preventDefault()
    navigate(linkDaBuscaDoTopo({ texto, bairro }))
  }

  return (
    <form className="busca-topo" role="search" onSubmit={verAnuncios}>
      <div className="busca-topo__pilula">
        <label className="busca-topo__campo">
          <span className="busca-topo__icone" aria-hidden="true">
            <IconeBusca />
          </span>
          <span className="busca-topo__rotulo">O que você procura?</span>
          <input
            type="search"
            value={texto}
            maxLength={80}
            autoComplete="off"
            onChange={(evento) => setTexto(evento.target.value)}
            onFocus={() => setFocado(true)}
            onBlur={() => setFocado(false)}
          />
          {mostrarDica ? (
            <span className="busca-topo__dica" aria-hidden="true">
              Buscar{' '}
              {parado ? (
                <strong>{PALAVRAS_DA_BUSCA.slice(0, 3).join(', ')}…</strong>
              ) : (
                <>
                  <strong>{palavra}</strong>
                  <span className="busca-topo__cursor" />
                </>
              )}
            </span>
          ) : null}
        </label>

        <label className="busca-topo__bairro">
          <span className="busca-topo__icone busca-topo__icone--pino" aria-hidden="true">
            <IconePino />
          </span>
          <span className="busca-topo__rotulo">Bairro</span>
          <select value={bairro} onChange={(evento) => setBairro(evento.target.value)}>
            <option value="">Todos os bairros</option>
            {bairros.map((nome) => (
              <option key={nome} value={nome}>
                {nome}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="busca-topo__acoes">
        <button className="busca-topo__botao" type="submit">
          Ver anúncios do meu bairro
          <span aria-hidden="true">→</span>
        </button>
        <Link className="busca-topo__anunciar" to="/cadastro?voltar=%2Fpublicar">Anunciar grátis</Link>
      </div>
    </form>
  )
}
