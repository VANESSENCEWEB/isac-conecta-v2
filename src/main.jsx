import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import './styles/tela.css'
import App from './App.jsx'

// Ponto de entrada da aplicação.
// Procura a div #root no index.html e desenha o componente App dentro dela.
// Não devolve valor: o resultado aparece na tela.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
