import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { IconeBusca, IconePino } from '../../components/Icones.jsx'
import { listarBairros } from '../../services/anuncios.js'
import { linkDaBuscaDoTopo } from '../../utils/topoDoInicio.js'
import './BuscaDoTopo.css'

// Busca do topo da página inicial, como no mockup:
//   • uma pílula com "o que você precisa encontrar hoje?" e o bairro;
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
            placeholder="o que você precisa encontrar hoje?"
            onChange={(evento) => setTexto(evento.target.value)}
          />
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
