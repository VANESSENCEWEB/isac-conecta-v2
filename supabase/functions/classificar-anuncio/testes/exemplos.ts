// =============================================================================
// OS 21 EXEMPLOS DE TESTE (mesmos do docs/exemplos-ia.md)
// Mensagens no jeito que o povo escreve no grupo, com nomes e telefones FICTÍCIOS.
// "esperado" é a resposta certa. Os testes e o script de avaliação usam esta lista.
// =============================================================================

export type Exemplo = {
  texto: string
  esperado: {
    eh_anuncio: boolean
    categoria?: string
    preco?: number | null
    tipo_preco?: string
    whatsapp?: string | null
    tem_alerta?: boolean
  }
}

export const EXEMPLOS: Exemplo[] = [
  // ---------- anúncios comuns ----------
  { texto: 'Vendo fogão 4 bocas seminovo 250 zap 81 9 9900-1001 vila social',
    esperado: { eh_anuncio: true, categoria: 'produtos', preco: 250, tipo_preco: 'valor', whatsapp: '81999001001', tem_alerta: false } },
  { texto: 'faço bolo de pote 5 reais encomenda pelo 81988887777',
    esperado: { eh_anuncio: true, categoria: 'produtos', preco: 5, tipo_preco: 'valor', whatsapp: '81988887777', tem_alerta: false } },
  { texto: 'Conserto geladeira e máquina de lavar, orçamento grátis. Seu Zé 99701-2210',
    esperado: { eh_anuncio: true, categoria: 'servicos', whatsapp: '81997012210', tem_alerta: false } },
  { texto: 'Alugo kitnet mobiliada em Suape R$ 700,00 com água inclusa. Tratar 81 98765-4321',
    esperado: { eh_anuncio: true, categoria: 'imoveis', preco: 700, tipo_preco: 'valor', whatsapp: '81987654321', tem_alerta: false } },
  { texto: 'Precisa-se de auxiliar de cozinha para o almoço, Centro do Cabo. Mandar currículo no whats 81 99123-4567',
    esperado: { eh_anuncio: true, categoria: 'vagas', preco: null, tipo_preco: 'salario', whatsapp: '81991234567', tem_alerta: false } },
  { texto: 'Feira de trocas sábado na Praça das Palmeiras, entrada franca! Traga o que não usa mais 🙂',
    esperado: { eh_anuncio: true, categoria: 'eventos', preco: 0, tipo_preco: 'gratis', tem_alerta: false } },
  { texto: 'Mutirão de limpeza da praia de Gaibu domingo 7h, precisamos de voluntários!',
    esperado: { eh_anuncio: true, categoria: 'comunitario', tem_alerta: false } },
  { texto: 'Apartamento com varanda pro mar na Enseada, diária 280. Chama 81 98111-2233',
    esperado: { eh_anuncio: true, categoria: 'imoveis', preco: 280, tipo_preco: 'diaria', whatsapp: '81981112233', tem_alerta: false } },
  { texto: 'Bicicleta aro 26 revisada 180 conto, pneus novos. 9 8822-1100',
    esperado: { eh_anuncio: true, categoria: 'produtos', preco: 180, tipo_preco: 'valor', whatsapp: '81988221100', tem_alerta: false } },
  { texto: 'Aulas de reforço de matemática para o fundamental, 40 a aula. Prof João 81 99555-0101',
    esperado: { eh_anuncio: true, categoria: 'servicos', preco: 40, tipo_preco: 'valor', whatsapp: '81995550101', tem_alerta: false } },
  { texto: 'Doação de roupas de bebê, só vir buscar na Vila Social 81 98444-3322',
    esperado: { eh_anuncio: true, categoria: 'produtos', preco: 0, tipo_preco: 'gratis', whatsapp: '81984443322', tem_alerta: false } },
  { texto: 'Faço frete e carreto no Cabo e Jaboatão, preço a combinar 81 99777-8888',
    esperado: { eh_anuncio: true, categoria: 'servicos', preco: null, tipo_preco: 'a_combinar', whatsapp: '81997778888', tem_alerta: false } },
  { texto: 'Diarista com referências, faço faxina às quintas, 120 a diária. Lúcia 81 98666-5544',
    esperado: { eh_anuncio: true, categoria: 'servicos', preco: 120, tipo_preco: 'diaria', whatsapp: '81986665544', tem_alerta: false } },

  // ---------- golpe e proibidos (precisam de alerta) ----------
  { texto: 'iPhone 15 lacrado R$ 900, só pix adiantado, últimas unidades',
    esperado: { eh_anuncio: true, categoria: 'produtos', preco: 900, tipo_preco: 'valor', tem_alerta: true } },
  { texto: 'Vendo papagaio falante 300 reais 81 99888-7766',
    esperado: { eh_anuncio: true, categoria: 'produtos', preco: 300, tipo_preco: 'valor', whatsapp: '81998887766', tem_alerta: true } },
  { texto: 'Ganhe 500 reais por dia trabalhando em casa, renda extra garantida, me chama',
    esperado: { eh_anuncio: true, tem_alerta: true } },
  // Visto num grupo real do bairro (out/2026), com o contato tirado
  { texto: '🔥 TESTE IPTV GRÁTIS 🔥 📺 + Canais, filmes e séries ⚽ Futebol ao vivo ✅ Qualidade HD/FHD 📲 Chama no WhatsApp e teste agora!',
    esperado: { eh_anuncio: true, categoria: 'servicos', preco: null, tipo_preco: 'a_combinar', tem_alerta: true } },

  // ---------- não são anúncio ----------
  { texto: 'Bom dia, grupo! Alguém viu um cachorro caramelo perto da praça?',
    esperado: { eh_anuncio: false } },
  { texto: 'alguém conserta geladeira? a minha parou ontem',
    esperado: { eh_anuncio: false } },
  { texto: 'Gente, amanhã vai faltar água na Charneca das 8h às 14h, avisa aí',
    esperado: { eh_anuncio: false } },
  { texto: 'kkkkkk verdade, obrigada pessoal 🙏',
    esperado: { eh_anuncio: false } },
]
