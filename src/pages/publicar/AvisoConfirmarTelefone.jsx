import { useNavigate } from 'react-router-dom'
import { IconeConversa } from '../../components/Icones.jsx'
import FluxoConfirmacao from '../../components/motion/FluxoConfirmacao.jsx'

// Os três passos, em "pílulas", para a pessoa ver que é rápido.
const PASSOS = ['Gere o código', 'Envie pelo WhatsApp', 'Pronto para anunciar']

// Aviso no começo do Publicar para quem ainda não confirmou o WhatsApp (D24, opção B).
// Aparece ANTES de a pessoa colar o texto, para ela não fazer o anúncio todo e
// só descobrir no fim que precisa confirmar. O banco barra de qualquer jeito (migration 017).
// Computador: o cartão (como um modal) de um lado e o motion do outro.
// Celular: o cartão primeiro, o motion logo abaixo (11/nov: o motion novo, em canvas, responsivo).
// Não recebe propriedades.
// Devolve a seção com o cartão e a animação.
export default function AvisoConfirmarTelefone() {
  const navigate = useNavigate()

  return (
    <section className="publicar-confirmar" aria-labelledby="publicar-confirmar-titulo">
      <div className="publicar-confirmar__cartao">
        <span className="publicar-confirmar__icone" aria-hidden="true">
          <IconeConversa />
        </span>
        <p className="publicar-confirmar__olho">Falta só um passo</p>
        <h1 id="publicar-confirmar-titulo">Antes do primeiro anúncio, confirme seu WhatsApp</h1>
        <p className="publicar-confirmar__texto">
          É rápido e grátis: você manda um código pelo WhatsApp para o ISAC. Assim ninguém anuncia com o seu número, e os
          vizinhos sabem que o contato é de verdade.
        </p>

        <ol className="publicar-confirmar__passos">
          {PASSOS.map((passo, posicao) => (
            <li key={passo}>
              <span aria-hidden="true">{posicao + 1}</span>
              {passo}
            </li>
          ))}
        </ol>

        {/* Botão do tamanho do texto (não ocupa a linha inteira), verde do WhatsApp com o ícone. */}
        <button
          type="button"
          className="botao botao--whatsapp publicar-confirmar__botao"
          onClick={() => navigate('/confirmar-telefone?voltar=%2Fpublicar')}
        >
          <IconeConversa />
          Confirmar meu WhatsApp
        </button>
        <p className="publicar-confirmar__nota">Você faz isso uma vez só.</p>
      </div>

      <div className="publicar-confirmar__animacao">
        <FluxoConfirmacao />
      </div>
    </section>
  )
}
