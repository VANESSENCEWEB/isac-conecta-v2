import { CONTATO_ISAC } from './contatoIsac.js'

// =============================================================================
// CONTATOS E REDES DO ISAC (menu lateral → "Fale com o ISAC", rodapé e regras)
//   • whatsapp e email: vêm das variáveis VITE_ISAC_WHATSAPP e VITE_ISAC_EMAIL
//     (no .env e na Vercel), os MESMOS da Ajuda do Perfil e da confirmação do
//     telefone. Para trocar o número, mude só a variável: o código não muda.
//   • instagram: o @, sem o arroba. Ex.: 'isac.cabo' (preencha aqui quando tiver).
// Enquanto um campo estiver vazio, o item NÃO aparece (ninguém clica num link quebrado).
// São dados públicos do Instituto (não é segredo).
// =============================================================================

export const CONTATOS_ISAC = {
  whatsapp: CONTATO_ISAC.whatsapp,
  instagram: '',
  email: CONTATO_ISAC.email,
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
