import { Link } from 'react-router-dom'
import { IconeBusca, IconeCasa, IconeEntrar, IconeMais } from './Icones.jsx'
import './NavegacaoInferior.css'

// Barra de baixo do visitante: Vitrine, Buscar, Publicar e Entrar.
// Recebe qual item está ativo e o que fazer em Buscar, Publicar e Entrar.
// Devolve a barra. O perfil morador entra numa etapa seguinte.
export default function NavegacaoInferior({ ativo = 'vitrine', onBuscar, onPublicar, onEntrar }) {
  return (
    <nav className="nav-inferior" aria-label="Navegação principal">
      <Link
        className={ativo === 'vitrine' ? 'nav-inferior__item nav-inferior__item--ativo' : 'nav-inferior__item'}
        to="/"
        aria-current={ativo === 'vitrine' ? 'page' : undefined}
      >
        <IconeCasa />
        <span>Vitrine</span>
      </Link>
      <button className="nav-inferior__item nav-inferior__item--solto" type="button" onClick={onBuscar}>
        <IconeBusca />
        <span>Buscar</span>
      </button>
      <button className="nav-inferior__publicar" type="button" aria-label="Publicar anúncio" onClick={onPublicar}>
        <IconeMais />
      </button>
      <button className="nav-inferior__item nav-inferior__item--solto" type="button" onClick={onEntrar}>
        <IconeEntrar />
        <span>Entrar</span>
      </button>
    </nav>
  )
}
