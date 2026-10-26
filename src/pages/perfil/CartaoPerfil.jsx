import { mesEAno } from '../../utils/converterAnuncio.js'
import { iniciais } from '../../utils/iniciais.js'

const NOMES_DOS_PAPEIS = { morador: 'Morador', comercio: 'Comércio', moderador: 'Equipe ISAC' }

// Cartão do topo do Perfil: as iniciais, o nome, o papel, o bairro e desde quando usa o app.
// A foto de perfil entra junto com o envio de fotos (etapa das fotos com WebP).
// Recebe a conta ({ nome, bairro, papel, verificado, desde }).
// Devolve o cartão.
export default function CartaoPerfil({ conta }) {
  const papel = NOMES_DOS_PAPEIS[conta.papel] || 'Morador'

  return (
    <section className="perfil-cartao" aria-label="Sua conta">
      <span className={`perfil-cartao__avatar perfil-cartao__avatar--${conta.papel}`} aria-hidden="true">
        {iniciais(conta.nome || 'Você')}
      </span>
      <div className="perfil-cartao__texto">
        <h1>{conta.nome || 'Sua conta'}</h1>
        <p className="perfil-cartao__selos">
          <span className={`perfil-cartao__papel perfil-cartao__papel--${conta.papel}`}>{papel}</span>
          {conta.verificado ? <span className="perfil-cartao__papel perfil-cartao__papel--verificado">✓ Verificado</span> : null}
        </p>
        <p className="perfil-cartao__linha">
          {conta.bairro || 'Bairro não informado'}
          {conta.desde ? ` · no app desde ${mesEAno(conta.desde)}` : ''}
        </p>
      </div>
    </section>
  )
}
