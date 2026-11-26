import { IconeEstrela, IconeEscudo, IconeLoja, IconeVerificado } from '../../components/Icones.jsx'

// O que o selo traz (os mesmos fatos das regras: RN06 e RN07).
const VANTAGENS = [
  { Icone: IconeEscudo, texto: 'A vizinhança vê que o ISAC conhece quem anuncia.' },
  { Icone: IconeEstrela, texto: 'Libera contratar destaque para os seus anúncios.' },
  { Icone: IconeLoja, texto: 'A equipe confere o endereço do seu ponto.' },
]

// Painel verde com o selo "carimbando" e as vantagens, uma depois da outra.
// Não recebe propriedades.
// Devolve o painel.
export default function VantagensDoSelo() {
  return (
    <aside className="vantagens" aria-label="O que o selo Verificado traz">
      <span className="vantagens__carimbo" aria-hidden="true"><IconeVerificado /></span>
      <ul>
        {VANTAGENS.map(({ Icone, texto }, posicao) => (
          <li key={texto} style={{ '--ordem': posicao }}>
            <span aria-hidden="true"><Icone /></span>
            {texto}
          </li>
        ))}
      </ul>
    </aside>
  )
}
