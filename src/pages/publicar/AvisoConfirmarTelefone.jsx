import { useNavigate } from 'react-router-dom'
import Botao from '../../components/Botao.jsx'
import { IconeEscudo } from '../../components/Icones.jsx'

// Aviso no começo do Publicar para quem ainda não confirmou o WhatsApp (D24, opção B).
// Aparece ANTES de a pessoa colar o texto, para ela não fazer o anúncio todo e
// só descobrir no fim que precisa confirmar. O banco barra de qualquer jeito (migration 017).
// Não recebe propriedades.
// Devolve o cartão com o botão para a tela "Confirme seu WhatsApp".
export default function AvisoConfirmarTelefone() {
  const navigate = useNavigate()

  return (
    <section className="publicar__bloco publicar-confirmar" aria-labelledby="publicar-confirmar-titulo">
      <span className="publicar-confirmar__icone" aria-hidden="true">
        <IconeEscudo />
      </span>
      <h1 id="publicar-confirmar-titulo">Antes do primeiro anúncio, confirme seu WhatsApp</h1>
      <p>
        É rápido e grátis: você manda um código pelo WhatsApp para o ISAC. Assim ninguém consegue anunciar com o seu
        número, e os vizinhos sabem que o contato é de verdade.
      </p>
      <Botao tipo="primario" icone onClick={() => navigate('/confirmar-telefone?voltar=%2Fpublicar')}>
        Confirmar meu WhatsApp
      </Botao>
    </section>
  )
}
