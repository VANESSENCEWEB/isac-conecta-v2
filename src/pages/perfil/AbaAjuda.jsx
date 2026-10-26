import { Link } from 'react-router-dom'
import AlertaSeguranca from '../../components/AlertaSeguranca.jsx'
import AjudaIsac from './AjudaIsac.jsx'

// Aba "Ajuda e segurança": contato do ISAC, dicas para negociar e os documentos.
// Não recebe propriedades.
// Devolve a aba.
export default function AbaAjuda() {
  return (
    <div className="perfil-abas-coluna">
      <AjudaIsac />
      <section className="perfil-bloco" aria-labelledby="titulo-dicas">
        <h2 id="titulo-dicas">Negocie com segurança</h2>
        <AlertaSeguranca />
        <ul className="perfil-dicas">
          <li>Não pague nada adiantado sem ter certeza de quem está do outro lado.</li>
          <li>Combine em lugar público e movimentado, de preferência de dia.</li>
          <li>Desconfie de preço muito abaixo do normal e de pressa.</li>
          <li>Nunca mande códigos que chegam por SMS ou WhatsApp.</li>
        </ul>
      </section>
      <section className="perfil-bloco" aria-labelledby="titulo-docs">
        <h2 id="titulo-docs">Documentos</h2>
        <p><Link to="/termos">Termos de uso</Link> · <Link to="/privacidade">Política de privacidade</Link></p>
      </section>
    </div>
  )
}
