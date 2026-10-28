import { Link, useLocation } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import { linkComVolta } from '../utils/destinoSeguro.js'
import { IconeMais } from './Icones.jsx'
import { itemAtivoDaRota, itensDaBarra } from './itensNavegacao.js'
import './NavegacaoInferior.css'

// Para onde o item leva.
// Recebe o item e se a pessoa já entrou.
// Devolve o caminho. Quem não entrou e toca em "Salvos" passa antes pela tela de Entrar.
function destinoDoItem(item, logado) {
  return item.precisaEntrar && !logado ? linkComVolta('/entrar', item.para) : item.para
}

// Barra de baixo, só no celular. No desktop os mesmos itens ficam no cabeçalho.
// Todos os perfis usam o mesmo desenho: 5 itens com ícone e nome, e o botão do meio
// (terracota) sempre no centro. O item da tela aberta fica verde.
// Não recebe propriedades: o perfil e a rota já dizem o que mostrar.
// Devolve a barra.
export default function NavegacaoInferior() {
  const { papel, logado } = useSessao()
  const { pathname } = useLocation()
  const itens = itensDaBarra(papel)
  const ativo = itemAtivoDaRota(pathname, papel)

  return (
    <nav className="nav-inferior" aria-label="Navegação principal">
      {itens.map((item) => {
        if (item.publicar) {
          return (
            <Link
              key={item.id}
              className="nav-inferior__publicar"
              to={item.para}
              aria-label={item.rotuloAcessivel || 'Publicar anúncio'}
            >
              <span className="nav-inferior__circulo" aria-hidden="true">
                <IconeMais />
              </span>
              <span className="nav-inferior__nome" aria-hidden="true">{item.rotulo}</span>
            </Link>
          )
        }

        const ligado = ativo === item.id
        const Icone = item.Icone

        return (
          <Link
            key={item.id}
            className={ligado ? 'nav-inferior__item nav-inferior__item--ativo' : 'nav-inferior__item'}
            to={destinoDoItem(item, logado)}
            aria-current={ligado ? 'page' : undefined}
          >
            <Icone />
            <span className="nav-inferior__nome">{item.rotulo}</span>
          </Link>
        )
      })}
    </nav>
  )
}
