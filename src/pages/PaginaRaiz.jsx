import { useSessao } from '../hooks/useSessao.js'
import Inicio from './visitante/Inicio.jsx'
import Vitrine from './Vitrine.jsx'

// O endereço "/" do site.
// Quem chega sem conta vê a página inicial, que explica o ISAC Conecta.
// Quem já entrou vai direto para a vitrine (não precisa ver a apresentação de novo).
// Não recebe propriedades.
// Devolve a página certa.
export default function PaginaRaiz() {
  const { logado, carregando } = useSessao()

  // Enquanto a sessão carrega, não mostra nada (evita piscar a página errada).
  if (carregando) {
    return <div className="tela" aria-busy="true" />
  }

  return logado ? <Vitrine /> : <Inicio />
}
