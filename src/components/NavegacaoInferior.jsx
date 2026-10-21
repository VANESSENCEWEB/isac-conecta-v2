import { Link, useLocation } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import {
  IconeBandeira,
  IconeBusca,
  IconeCasa,
  IconeEntrar,
  IconeFila,
  IconeLista,
  IconeLoja,
  IconeMais,
  IconePainel,
  IconePessoa,
  IconeVerificado,
} from './Icones.jsx'
import './NavegacaoInferior.css'

// Itens de cada perfil. O comércio troca "Anúncios" por "Negócio", como no Figma.
const ITENS = {
  visitante: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/', Icone: IconeCasa },
    { id: 'buscar', rotulo: 'Buscar', para: '/buscar', Icone: IconeBusca },
    { id: 'publicar', publicar: true, para: '/publicar' },
    { id: 'entrar', rotulo: 'Entrar', para: '/entrar', Icone: IconeEntrar },
  ],
  morador: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/', Icone: IconeCasa },
    { id: 'buscar', rotulo: 'Buscar', para: '/buscar', Icone: IconeBusca },
    { id: 'publicar', publicar: true, para: '/publicar' },
    { id: 'anuncios', rotulo: 'Anúncios', para: '/meus-anuncios', Icone: IconeLista },
    { id: 'perfil', rotulo: 'Perfil', para: '/perfil', Icone: IconePessoa },
  ],
  comercio: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/', Icone: IconeCasa },
    { id: 'buscar', rotulo: 'Buscar', para: '/buscar', Icone: IconeBusca },
    { id: 'publicar', publicar: true, para: '/publicar' },
    { id: 'negocio', rotulo: 'Negócio', para: '/negocio', Icone: IconeLoja },
    { id: 'perfil', rotulo: 'Perfil', para: '/perfil', Icone: IconePessoa },
  ],
  moderador: [
    { id: 'fila', rotulo: 'Fila', para: '/equipe/fila', Icone: IconeFila },
    { id: 'denuncias', rotulo: 'Denúncias', para: '/equipe/denuncias', Icone: IconeBandeira },
    { id: 'selos', rotulo: 'Selos', para: '/equipe/selos', Icone: IconeVerificado },
    { id: 'painel', rotulo: 'Painel', para: '/equipe/painel', Icone: IconePainel },
    { id: 'perfil', rotulo: 'Perfil', para: '/perfil', Icone: IconePessoa },
  ],
}

// Descobre qual item da barra combina com o endereço.
// Recebe o caminho, por exemplo "/meus-anuncios/12".
// Devolve o id do item, ou null quando nenhuma aba fica marcada.
function itemAtivoDaRota(caminho) {
  if (caminho === '/buscar') return 'buscar'
  if (caminho === '/' || caminho.startsWith('/anuncio/')) return 'vitrine'
  if (caminho.startsWith('/meus-anuncios')) return 'anuncios'
  if (caminho.startsWith('/negocio')) return 'negocio'
  if (caminho === '/perfil') return 'perfil'
  if (caminho === '/equipe/fila' || caminho.startsWith('/equipe/anuncio/')) return 'fila'
  if (caminho.startsWith('/equipe/denuncias')) return 'denuncias'
  if (caminho.startsWith('/equipe/selos')) return 'selos'
  if (caminho.startsWith('/equipe/painel')) return 'painel'

  return null
}

// Barra de baixo. Os itens mudam com o perfil da sessão.
// Não recebe propriedades: o perfil e a rota já dizem o que mostrar.
// Devolve a barra.
export default function NavegacaoInferior() {
  const { papel } = useSessao()
  const { pathname } = useLocation()
  const itens = ITENS[papel] || ITENS.visitante
  const ativo = itemAtivoDaRota(pathname)
  const cheia = itens.length > 4

  return (
    <nav className={cheia ? 'nav-inferior nav-inferior--cheia' : 'nav-inferior'} aria-label="Navegação principal">
      {itens.map((item) => {
        if (item.publicar) {
          return (
            <Link key={item.id} className="nav-inferior__publicar" to={item.para} aria-label="Publicar anúncio">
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
