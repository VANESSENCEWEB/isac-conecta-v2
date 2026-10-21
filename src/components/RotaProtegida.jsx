import { Link, Navigate } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import CascaPagina from './CascaPagina.jsx'
import EntreParaPublicar from '../pages/EntreParaPublicar.jsx'
import '../pages/TelaEtapa.css'

// Guarda de experiência. Quem protege de verdade é o RLS do banco.
// Recebe os papéis que podem entrar (se omitido, qualquer pessoa logada) e a tela.
// Devolve a tela, o convite para entrar, ou o aviso de outro perfil.
export default function RotaProtegida({ papeis, children }) {
  const { logado, papel } = useSessao()

  if (!logado) {
    return <EntreParaPublicar />
  }

  if (papeis && !papeis.includes(papel)) {
    return <ForaDoPerfil />
  }

  return children
}

// Manda quem já está no perfil de teste para a vitrine.
// Recebe a tela de Entrar ou Cadastro.
// Devolve essa tela, ou um desvio para a raiz.
export function RotaSoVisitante({ children }) {
  const { logado } = useSessao()

  if (logado) {
    return <Navigate to="/" replace />
  }

  return children
}

// Aviso para quem está logado, mas o papel não entra nesta área.
// Não recebe argumentos.
// Devolve o texto e o caminho de volta.
function ForaDoPerfil() {
  return (
    <CascaPagina>
      <main className="fora-perfil">
        <h1>Esta área é de outro perfil</h1>
        <p>Troque o perfil de teste ou volte para a vitrine.</p>
        <Link to="/">Voltar para a vitrine</Link>
      </main>
    </CascaPagina>
  )
}
