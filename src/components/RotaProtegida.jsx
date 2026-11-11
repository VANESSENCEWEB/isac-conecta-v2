import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import { cadastroEstaEmAndamento } from '../utils/cadastroEmAndamento.js'
import { destinoSeguro } from '../utils/destinoSeguro.js'
import CascaPagina from './CascaPagina.jsx'
import EntreParaPublicar from '../pages/EntreParaPublicar.jsx'
import '../pages/Conta.css'
import '../pages/TelaEtapa.css'

// Guarda de experiência. Quem protege de verdade é o RLS do banco.
// Recebe os papéis que podem entrar (se omitido, qualquer pessoa logada) e a tela.
// Devolve a tela, o convite para entrar, ou o aviso de outro perfil.
export default function RotaProtegida({ papeis, children }) {
  const { logado, papel, carregando } = useSessao()
  const { pathname, search } = useLocation()

  if (carregando) {
    return <AguardandoConta />
  }

  if (!logado) {
    // Quem veio pela aba "Salvos" vê o convite de salvos; o resto, o de publicar.
    const motivo = pathname === '/perfil' && new URLSearchParams(search).get('aba') === 'salvos' ? 'salvos' : 'publicar'
    return <EntreParaPublicar motivo={motivo} />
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
  const { logado, carregando } = useSessao()
  // Quem veio de um convite volta para ele (só caminhos do próprio site).
  const [parametros] = useSearchParams()

  if (carregando) {
    return <AguardandoConta />
  }

  // Quem acabou de criar a conta fica nesta tela até anotar o código de recuperação.
  if (logado && !cadastroEstaEmAndamento()) {
    return <Navigate to={destinoSeguro(parametros.get('voltar'))} replace />
  }

  return children
}

// Espera a sessão real antes de decidir se a pessoa pode ver a tela.
// Não recebe argumentos.
// Devolve uma frase curta, dentro da casca da página.
function AguardandoConta() {
  return (
    <CascaPagina>
      <main className="aguardando-conta">
        <p>Abrindo sua conta…</p>
      </main>
    </CascaPagina>
  )
}

// Aviso para quem está logado, mas o papel não entra nesta área.
// Não recebe argumentos.
// Devolve o texto e o caminho de volta.
function ForaDoPerfil() {
  return (
    <CascaPagina>
      <main className="fora-perfil">
        <h1>Esta área é de outro perfil</h1>
        <p>Volte para a vitrine.</p>
        <Link to="/vitrine">Voltar para a vitrine</Link>
      </main>
    </CascaPagina>
  )
}
