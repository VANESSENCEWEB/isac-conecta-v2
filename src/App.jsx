import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProvedorFavoritos } from './contexto/Favoritos.jsx'
import Componentes from './pages/Componentes.jsx'
import Detalhe from './pages/Detalhe.jsx'
import Vitrine from './pages/Vitrine.jsx'

// Liga as rotas desta etapa.
// Não recebe propriedades.
// Devolve o roteador. A raiz abre a Vitrine. /componentes continua disponível.
export default function App() {
  return (
    <BrowserRouter>
      <ProvedorFavoritos>
        <Routes>
          <Route path="/" element={<Vitrine />} />
          <Route path="/anuncio/:id" element={<Detalhe />} />
          <Route path="/componentes" element={<Componentes />} />
        </Routes>
      </ProvedorFavoritos>
    </BrowserRouter>
  )
}
