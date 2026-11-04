import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import './styles/tela.css'
import './styles/categorias.css'
import './styles/acessibilidade.css'
import App from './App.jsx'
import { aplicarPreferencias, lerPreferencias } from './utils/acessibilidade.js'

// Aplica as opções de acessibilidade salvas (Texto maior, Alto contraste, Menos animação)
// antes de desenhar a tela, para a página não "pular" depois de aberta.
aplicarPreferencias(lerPreferencias())

// Ponto de entrada da aplicação.
// Procura a div #root no index.html e desenha o componente App dentro dela.
// Não devolve valor: o resultado aparece na tela.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
