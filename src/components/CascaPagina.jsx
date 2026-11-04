import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Cabecalho from './Cabecalho.jsx'
import NavegacaoInferior from './NavegacaoInferior.jsx'
import Rodape from './Rodape.jsx'
import './CascaPagina.css'

// Cabeçalho e barra usados nas telas que não são a Vitrine nem o Detalhe.
// Recebe o miolo da página (children) e a variante do cabeçalho ("app" ou "inicio").
// Devolve a página com busca, filtros, Anunciar, o menu ☰, a navegação do perfil e o rodapé.
export default function CascaPagina({ children, variante = 'app' }) {
  const navigate = useNavigate()
  const [busca, setBusca] = useState('')

  // Manda a busca para a vitrine depois de 400 ms sem digitar.
  // A dependência é o texto da busca.
  // Não devolve valor.
  useEffect(() => {
    const texto = busca.trim()

    if (!texto) {
      return undefined
    }

    const relogio = window.setTimeout(() => {
      navigate(`/vitrine?q=${encodeURIComponent(texto)}`)
    }, 400)

    return () => window.clearTimeout(relogio)
  }, [busca, navigate])

  return (
    <div className="tela">
      <div className="topo-pagina">
        <Cabecalho
          variante={variante}
          busca={busca}
          onBusca={setBusca}
          onFiltros={() => navigate('/buscar')}
          onAnunciar={() => navigate('/publicar')}
        />
        <NavegacaoInferior />
      </div>

      {children}

      <Rodape />
    </div>
  )
}
