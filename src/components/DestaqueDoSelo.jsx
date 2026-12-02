import { IconeVerificado } from './Icones.jsx'
import './DestaqueDoSelo.css'

// Os passos para o comércio conseguir o selo (os mesmos da tela "Pedir selo", RF28).
const PASSOS = [
  'No menu Negócio, abrir "Pedir selo".',
  'Informar o nome do comércio, o endereço e o Instagram.',
  'A equipe do ISAC confere e aprova. Aprovado, libera contratar destaque.',
]

// Quadro azul do selo "Verificado" (o azul do check do Instagram) com a dica de como conseguir.
// O selo quer dizer "o ISAC conhece quem anuncia" (RN07). Não garante o produto.
// Não recebe propriedades.
// Devolve o quadro, com o selo grande, o que ele significa e os passos.
export default function DestaqueDoSelo() {
  return (
    <aside className="destaque-selo" aria-label="Sobre o selo Verificado">
      <div className="destaque-selo__topo">
        <span className="destaque-selo__icone"><IconeVerificado /></span>
        <div>
          <p className="destaque-selo__titulo">Selo Verificado</p>
          <p className="destaque-selo__texto">
            Aprovar quer dizer "o ISAC conhece quem anuncia". Não garante o produto (RN07).
          </p>
        </div>
      </div>

      <p className="destaque-selo__dica">Como o comércio consegue o selo</p>
      <ol className="destaque-selo__passos">
        {PASSOS.map((passo) => (
          <li key={passo}>{passo}</li>
        ))}
      </ol>
    </aside>
  )
}
