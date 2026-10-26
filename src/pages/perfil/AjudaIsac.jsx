import { CONTATO_ISAC } from '../../dados/contatoIsac.js'

// Cartão "Precisa de ajuda?": fala com a equipe do ISAC por WhatsApp ou e-mail.
// Não recebe propriedades: o contato vem das variáveis VITE_ISAC_WHATSAPP e VITE_ISAC_EMAIL.
// Devolve o cartão, ou um aviso enquanto o ISAC não informar o contato.
export default function AjudaIsac() {
  const mensagem = encodeURIComponent('Olá, equipe do ISAC! Preciso de ajuda com o ISAC Conecta.')

  return (
    <section className="perfil-ajuda" aria-labelledby="titulo-ajuda">
      <h2 id="titulo-ajuda">Precisa de ajuda?</h2>
      <p>A equipe do ISAC responde dúvidas sobre anúncios, moderação e a sua conta.</p>
      <div className="perfil-ajuda__links">
        {CONTATO_ISAC.whatsapp ? (
          <a className="botao botao--primario" href={`https://wa.me/${CONTATO_ISAC.whatsapp}?text=${mensagem}`} target="_blank" rel="noopener noreferrer">
            Falar com o ISAC
          </a>
        ) : null}
        {CONTATO_ISAC.email ? (
          <a className="botao botao--secundario" href={`mailto:${CONTATO_ISAC.email}`}>Mandar e-mail</a>
        ) : null}
        {!CONTATO_ISAC.whatsapp && !CONTATO_ISAC.email ? (
          <p className="perfil-ajuda__aviso">O contato do ISAC ainda vai ser informado aqui.</p>
        ) : null}
      </div>
    </section>
  )
}
