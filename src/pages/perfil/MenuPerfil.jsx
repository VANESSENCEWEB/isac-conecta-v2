import { Link } from 'react-router-dom'
import { IconeMais, IconeSair } from '../../components/Icones.jsx'
import { MENU_POR_PAPEL } from './itensDoPerfil.js'

// Cor do ícone de cada item (só para ajudar o olho a achar o que procura).
const TONS = { resumo: 'verde', anuncios: 'laranja', negocio: 'laranja', salvos: 'vermelho', historico: 'azul', dados: 'roxo', senha: 'dourado', ajuda: 'verde', selo: 'azul' }

// O menu: no computador fica na lateral; no celular vira uma grade de atalhos (ícone colorido com o nome embaixo).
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
          const classe = `perfil-menu__item perfil-menu__item--${TONS[item.id] || 'verde'}${ativo ? ' perfil-menu__item--ativo' : ''}`
          const conteudo = (
            <>
              <span className="perfil-menu__icone" aria-hidden="true">
                <item.Icone />
              </span>
              <span className="perfil-menu__nome">{item.rotulo}</span>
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
            <span className="perfil-menu__icone" aria-hidden="true">
              <IconeSair />
            </span>
            <span className="perfil-menu__nome">{saindo ? 'Saindo…' : 'Sair'}</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}
