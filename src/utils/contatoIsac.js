// =============================================================================
// CONTATO COM A EQUIPE DO ISAC
// Usado quando a pessoa acha que o pedido de ajuste ou a recusa foi um engano,
// e na área de ajuda do Perfil.
//
// O WhatsApp e o e-mail oficiais vêm das variáveis VITE_ISAC_WHATSAPP e VITE_ISAC_EMAIL
// (no .env e no Vercel). São contatos públicos do Instituto, então podem ficar no site.
// Enquanto o ISAC não confirmar, elas ficam vazias e a tela avisa.
// =============================================================================

// Lê o contato oficial do ISAC.
// Recebe as variáveis { VITE_ISAC_WHATSAPP, VITE_ISAC_EMAIL } (quem lê do .env é src/dados/contatoIsac.js).
// Devolve { whatsapp, email }: o WhatsApp só com números, com 55; vazios se não houver.
export function lerContatoDoIsac(variaveis = {}) {
  let whatsapp = String(variaveis.VITE_ISAC_WHATSAPP || '').replace(/\D/g, '')

  if (whatsapp.length === 10 || whatsapp.length === 11) {
    whatsapp = `55${whatsapp}`
  }

  const email = String(variaveis.VITE_ISAC_EMAIL || '').trim()

  return {
    whatsapp: whatsapp.length >= 12 && whatsapp.length <= 13 ? whatsapp : '',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '',
  }
}

// Monta a mensagem de quem quer que a equipe reveja a decisão.
// Recebe o anúncio ({ id, titulo, status }).
// Devolve o texto, com um código curto para a equipe achar o anúncio.
export function mensagemDeRevisao(anuncio) {
  const codigo = String(anuncio.id || '').slice(0, 8).toUpperCase()
  const decisao = anuncio.status === 'recusado' ? 'a recusa' : 'o pedido de ajuste'

  return `Olá, equipe do ISAC! Publiquei o anúncio "${anuncio.titulo}" (código ${codigo}) e acho que ${decisao} foi um engano. Vocês podem rever, por favor?`
}

// Monta os links para falar com o ISAC sobre um anúncio.
// Recebe o anúncio e o contato (de lerContatoDoIsac).
// Devolve { whatsapp, email }: os links prontos, ou vazios quando o contato não existe.
export function linksDeRevisao(anuncio, contato) {
  const texto = mensagemDeRevisao(anuncio)

  return {
    whatsapp: contato.whatsapp ? `https://wa.me/${contato.whatsapp}?text=${encodeURIComponent(texto)}` : '',
    email: contato.email
      ? `mailto:${contato.email}?subject=${encodeURIComponent('Revisão de anúncio')}&body=${encodeURIComponent(texto)}`
      : '',
  }
}
