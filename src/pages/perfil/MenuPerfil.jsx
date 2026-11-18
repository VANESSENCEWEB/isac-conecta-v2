import { Link } from 'react-router-dom'
import { IconeMais, IconeSair } from '../../components/Icones.jsx'
import { MENU_POR_PAPEL } from './itensDoPerfil.js'

// O menu: no computador fica na lateral; no celular vira uma faixa que rola para o lado.
// Recebe o papel, a aba aberta, a troca de aba, o sair e se está saindo.
// Devolve a navegação.
export default function MenuPerfil({ papel, aba, onAba, onSair, saindo }) {
  const itens = MENU_POR_PAPEL[papel] || MENU_POR_PAPEL.morador

  return (
    <nav className="perfil-menu" aria-label="Menu do perfil">
      <ul>
        <li className="perfil-menu__publicar">
          <Link className="perfil-menu__cta" to="/publicar">
            <IconeMais />
            <span>Publicar anúncio</span>
          </Link>
        </li>
        {itens.map((item) => {
          const ativo = item.aba === aba
          const classe = ativo ? 'perfil-menu__item perfil-menu__item--ativo' : 'perfil-menu__item'
          const conteudo = (
            <>
              <item.Icone />
              <span>{item.rotulo}</span>
            </>
          )

          return (
            <li key={item.id}>
              {item.para ? (
                <Link className={classe} to={item.para}>{conteudo}</Link>
              ) : (
                <button type="button" className={classe} aria-current={ativo ? 'page' : undefined} onClick={() => onAba(item.aba)}>
                  {conteudo}
                </button>
              )}
            </li>
          )
        })}
        <li>
          <button type="button" className="perfil-menu__item perfil-menu__item--sair" onClick={onSair} disabled={saindo}>
            <IconeSair />
            <span>{saindo ? 'Saindo…' : 'Sair'}</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}
