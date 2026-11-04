import { Link } from 'react-router-dom'
import { useSessao } from '../hooks/useSessao.js'
import { IconeMais, IconeSeta } from './Icones.jsx'
import './CardSeuAnuncio.css'

// Card-convite que aparece no meio da lista "Perto de você":
// "O próximo pode ser o seu" + botão Anunciar grátis.
// Leva para /publicar (o visitante vê antes o convite "Entre para publicar").
// A equipe do ISAC não publica anúncio próprio, então para ela o card não aparece.
// Não recebe propriedades.
// Devolve o card, ou nada para a equipe.
export default function CardSeuAnuncio() {
  const { papel } = useSessao()

  if (papel === 'moderador') {
    return null
  }

  return (
    <Link className="card-seu-anuncio" to="/publicar">
      <span className="card-seu-anuncio__icone" aria-hidden="true">
        <IconeMais />
      </span>
      <span className="card-seu-anuncio__texto">
        <strong>O próximo pode ser o seu</strong>
        <span>Cole a mensagem do grupo ou escreva do seu jeito. É grátis.</span>
      </span>
      <span className="card-seu-anuncio__acao">
        Anunciar
        <IconeSeta />
      </span>
    </Link>
  )
}
