import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Componentes from './pages/Componentes.jsx'

// Liga as rotas desta etapa.
// Não recebe propriedades.
// Devolve o roteador. A raiz abre a página de componentes até a Vitrine existir.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/componentes" replace />} />
        <Route path="/componentes" element={<Componentes />} />
      </Routes>
    </BrowserRouter>
  )
}
