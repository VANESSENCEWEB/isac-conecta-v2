import { Link } from 'react-router-dom'
import CascaPagina from '../components/CascaPagina.jsx'
import './TelaEtapa.css'

// Lugar reservado para uma tela que entra numa etapa seguinte.
// Recebe o título, o texto, o número da etapa, um aviso opcional e links opcionais.
// Devolve a página com o cabeçalho e a barra do perfil.
export default function TelaEtapa({ titulo, texto, etapa, aviso, links = [] }) {
  return (
    <CascaPagina>
      <main className="tela-etapa">
        <p className="tela-etapa__marca">Entra na etapa {etapa}</p>
        <h1>{titulo}</h1>
        <p>{texto}</p>
        {aviso ? <p className="tela-etapa__aviso">{aviso}</p> : null}
        {links.length > 0 ? (
          <ul className="tela-etapa__links">
            {links.map((link) => (
              <li key={link.para}>
                <Link to={link.para}>{link.rotulo}</Link>
              </li>
            ))}
          </ul>
        ) : null}
      </main>
    </CascaPagina>
  )
}
