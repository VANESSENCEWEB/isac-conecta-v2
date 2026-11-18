import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import SeloWhatsapp from '../../components/SeloWhatsapp.jsx'
import { useConfirmacaoTelefone } from '../../hooks/useConfirmacaoTelefone.js'
import { mesEAno } from '../../utils/converterAnuncio.js'

const NOMES_DOS_PAPEIS = { morador: 'Morador', comercio: 'Comércio', moderador: 'Equipe ISAC' }

// Cartão do topo do Perfil: as iniciais, o nome, o papel, o bairro e desde quando usa o app.
// A foto de perfil aparece quando a pessoa colocou uma (senão, as iniciais).
// Recebe a conta ({ nome, bairro, papel, verificado, desde }).
// Devolve o cartão.
export default function CartaoPerfil({ conta }) {
  const papel = NOMES_DOS_PAPEIS[conta.papel] || 'Morador'
  // O WhatsApp desta conta já foi confirmado pela equipe? (mesma regra do banco)
  const { carregando, confirmado, erro } = useConfirmacaoTelefone()
  const naoConfirmado = !carregando && !erro && !confirmado

  return (
    <section className="perfil-cartao" aria-label="Sua conta">
      <Avatar nome={conta.nome} foto={conta.foto} className={`perfil-cartao__avatar perfil-cartao__avatar--${conta.papel}`} />
      <div className="perfil-cartao__texto">
        <h1>{conta.nome || 'Sua conta'}</h1>
        <p className="perfil-cartao__selos">
          <span className={`perfil-cartao__papel perfil-cartao__papel--${conta.papel}`}>{papel}</span>
          {conta.verificado ? <span className="perfil-cartao__papel perfil-cartao__papel--verificado">✓ Verificado</span> : null}
          {!carregando && confirmado ? <SeloWhatsapp tamanho="pequeno" /> : null}
        </p>
        {naoConfirmado ? (
          <p className="perfil-cartao__confirmar">
            <Link to="/confirmar-telefone">Confirmar meu WhatsApp</Link>
          </p>
        ) : null}
        <p className="perfil-cartao__linha">
          {conta.bairro || 'Bairro não informado'}
          {conta.desde ? ` · no app desde ${mesEAno(conta.desde)}` : ''}
        </p>
      </div>
    </section>
  )
}
