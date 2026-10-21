// Ponto de entrada da página de demonstração (demo-motion.html).
// Carrega os tokens e o estilo base do app e desenha a <Demo /> na div #root.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../../styles/tokens.css'
import '../../../styles/base.css'
import Demo from './Demo.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
)
