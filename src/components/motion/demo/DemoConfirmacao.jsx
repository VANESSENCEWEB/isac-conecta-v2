// Ponto de entrada da página de demonstração (demo-confirmacao.html).
// Mostra o aviso "Antes do primeiro anúncio, confirme seu WhatsApp" do /publicar,
// com o motion novo, sem login. Redimensione a janela (ou use o modo celular do
// navegador) para ver o layout de computador e o de celular.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import '../../../styles/tokens.css'
import '../../../styles/base.css'
import '../../../components/Botao.css'
import '../../../pages/Publicar.css'
import AvisoConfirmarTelefone from '../../../pages/publicar/AvisoConfirmarTelefone.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MemoryRouter>
      <main className="publicar publicar--entrada" style={{ padding: '16px' }}>
        <AvisoConfirmarTelefone />
      </main>
    </MemoryRouter>
  </StrictMode>,
)
