// =============================================================================
// CONTATOS E REDES DO ISAC (menu lateral → "Fale com o ISAC" e ícones das redes)
// ⚠️ Preencha com os dados oficiais do Instituto. Enquanto um campo estiver vazio,
// o item NÃO aparece no menu (assim ninguém clica num link quebrado).
//   • whatsapp: só números, com DDI e DDD. Ex.: '5581999999999'
//   • instagram: o @, sem o arroba. Ex.: 'isac.cabo'
//   • email: o e-mail de contato. Ex.: 'contato@isac.org.br'
// São dados públicos do Instituto (não é segredo), por isso podem ficar no código.
// =============================================================================

export const CONTATOS_ISAC = {
  whatsapp: '',
  instagram: '',
  email: '',
}

// Mensagem que já vem escrita quando a pessoa abre o WhatsApp do ISAC pelo menu.
const MENSAGEM_PADRAO = 'Olá! Vim pelo ISAC Conecta e tenho uma dúvida.'

// Monta os links de contato que estão preenchidos.
// Recebe os contatos (por padrão, os de cima).
// Devolve uma lista [{ id, rotulo, href }]. O texto vai codificado (encodeURIComponent).
export function linksDeContato(contatos = CONTATOS_ISAC) {
  const links = []
  const numero = String(contatos.whatsapp || '').replace(/\D/g, '')
  const instagram = String(contatos.instagram || '').replace(/^@/, '').trim()
  const email = String(contatos.email || '').trim()

  if (numero) {
    links.push({ id: 'whatsapp', rotulo: 'WhatsApp do ISAC', href: `https://wa.me/${numero}?text=${encodeURIComponent(MENSAGEM_PADRAO)}` })
  }

  if (instagram) {
    links.push({ id: 'instagram', rotulo: 'Instagram do ISAC', href: `https://www.instagram.com/${encodeURIComponent(instagram)}/` })
  }

  if (email) {
    links.push({ id: 'email', rotulo: 'E-mail do ISAC', href: `mailto:${encodeURIComponent(email)}` })
  }

  return links
}
