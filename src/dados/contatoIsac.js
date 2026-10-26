import { lerContatoDoIsac } from '../utils/contatoIsac.js'

// O contato oficial do ISAC, lido das variáveis do .env (ou do Vercel).
// Os nomes precisam estar escritos assim, por inteiro, para o Vite trocar pelo valor no build.
// Fica { whatsapp: '', email: '' } enquanto o ISAC não confirmar os contatos.
export const CONTATO_ISAC = lerContatoDoIsac({
  VITE_ISAC_WHATSAPP: import.meta.env.VITE_ISAC_WHATSAPP,
  VITE_ISAC_EMAIL: import.meta.env.VITE_ISAC_EMAIL,
})
