import { Link, useLocation } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import { IconeMais } from './Icones.jsx'
import { itemAtivoDaRota, itensDaBarra } from './itensNavegacao.js'
import './NavegacaoInferior.css'

// Barra de baixo, só no celular. No desktop os mesmos itens ficam no cabeçalho.
// Não recebe propriedades: o perfil e a rota já dizem o que mostrar.
// Devolve a barra.
export default function NavegacaoInferior() {
  const { papel } = useSessao()
  const { pathname } = useLocation()
  const itens = itensDaBarra(papel)
  const ativo = itemAtivoDaRota(pathname, papel)
  const cheia = itens.length > 4

  return (
    <nav className={cheia ? 'nav-inferior nav-inferior--cheia' : 'nav-inferior'} aria-label="Navegação principal">
      {itens.map((item) => {
        if (item.publicar) {
          return (
            <Link key={item.id} className="nav-inferior__publicar" to={item.para} aria-label={item.rotuloAcessivel || 'Publicar anúncio'}>
              <IconeMais />
            </Link>
          )
        }

        const ligado = ativo === item.id
        const Icone = item.Icone

        return (
          <Link
            key={item.id}
            className={ligado ? 'nav-inferior__item nav-inferior__item--ativo' : 'nav-inferior__item nav-inferior__item--solto'}
            to={item.para}
            aria-current={ligado ? 'page' : undefined}
          >
            <Icone />
            <span>{item.rotulo}</span>
          </Link>
        )
      })}
    </nav>
  )
}
