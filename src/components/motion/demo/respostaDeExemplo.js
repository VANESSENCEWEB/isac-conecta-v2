// Uma resposta da função classificar-anuncio, no formato real (supabase/GUIA-IA.md).
// Os dados são FICTÍCIOS (os mesmos tipos de mensagem do docs/exemplos-ia.md).
// Serve só para a página de demonstração do motion.

export const RESPOSTA_DE_EXEMPLO = {
  versao_prompt: '1.1',
  fonte: 'ia',
  resumo: { mensagens_lidas: 63, anuncios: 7, para_revisar: 2, ignoradas: 55 },
  itens: [
    {
      indice: 3, categoria: 'produtos', titulo: 'Fogão 4 bocas seminovo', descricao: 'Fogão 4 bocas seminovo, retirar no local.',
      preco: 250, tipo_preco: 'valor', whatsapp: '81999001001', bairro: 'Vila Social', alerta: null, confianca: 0.94,
      grupo_duplicado: 'g1', repetido_na_conversa: false, ja_publicado_id: null,
      texto_original: 'Vendo fogão 4 bocas seminovo 250 zap 81 99900-1001 vila social',
    },
    {
      indice: 9, categoria: 'servicos', titulo: 'Conserto de geladeira e máquina', descricao: 'Conserto de geladeira e máquina de lavar, orçamento grátis.',
      preco: null, tipo_preco: 'a_combinar', whatsapp: '81997012210', bairro: null, alerta: null, confianca: 0.91,
      grupo_duplicado: null, repetido_na_conversa: false, ja_publicado_id: null,
      texto_original: 'Conserto geladeira e máquina de lavar, orçamento grátis. 99701-2210',
    },
    {
      indice: 14, categoria: 'produtos', titulo: 'Bolo de pote sob encomenda', descricao: 'Bolo de pote sob encomenda.',
      preco: 5, tipo_preco: 'valor', whatsapp: '81988887777', bairro: null, alerta: null, confianca: 0.89,
      grupo_duplicado: null, repetido_na_conversa: false, ja_publicado_id: null,
      texto_original: 'faço bolo de pote 5 reais encomenda pelo 81988887777',
    },
    {
      indice: 21, categoria: 'imoveis', titulo: 'Kitnet mobiliada em Suape', descricao: 'Kitnet mobiliada com água inclusa.',
      preco: 700, tipo_preco: 'valor', whatsapp: '81987654321', bairro: 'Suape', alerta: null, confianca: 0.92,
      grupo_duplicado: null, repetido_na_conversa: false, ja_publicado_id: null,
      texto_original: 'Alugo kitnet mobiliada em Suape R$ 700,00 com água inclusa. Tratar 81 98765-4321',
    },
    {
      indice: 30, categoria: 'produtos', titulo: 'iPhone 15 lacrado', descricao: 'iPhone 15 lacrado, pagamento só por Pix adiantado.',
      preco: 900, tipo_preco: 'valor', whatsapp: null, bairro: null, alerta: 'Pede pagamento adiantado · Preço muito abaixo do normal', confianca: 0.88,
      grupo_duplicado: null, repetido_na_conversa: false, ja_publicado_id: null,
      texto_original: 'iPhone 15 lacrado R$ 900, só pix adiantado, últimas unidades',
    },
    {
      indice: 38, categoria: 'vagas', titulo: 'Auxiliar de cozinha no Centro', descricao: 'Vaga de auxiliar de cozinha para o almoço.',
      preco: null, tipo_preco: 'salario', whatsapp: '81991234567', bairro: 'Centro do Cabo', alerta: null, confianca: 0.9,
      grupo_duplicado: null, repetido_na_conversa: false, ja_publicado_id: null,
      texto_original: 'Precisa-se de auxiliar de cozinha para o almoço, Centro do Cabo. Mandar currículo no whats 81 99123-4567',
    },
    {
      indice: 44, categoria: 'produtos', titulo: 'Fogão 4 bocas seminovo', descricao: 'Fogão 4 bocas, ainda disponível.',
      preco: 250, tipo_preco: 'valor', whatsapp: '81999001001', bairro: 'Vila Social', alerta: null, confianca: 0.9,
      grupo_duplicado: 'g1', repetido_na_conversa: true, ja_publicado_id: null,
      texto_original: 'fogão 4 bocas ainda disponível 250 zap 99900-1001',
    },
    {
      indice: 51, categoria: 'produtos', titulo: 'Papagaio falante', descricao: 'Papagaio falante.',
      preco: 300, tipo_preco: 'valor', whatsapp: '81998887766', bairro: null, alerta: 'Item proibido: animal silvestre', confianca: 0.86,
      grupo_duplicado: null, repetido_na_conversa: false, ja_publicado_id: null,
      texto_original: 'Vendo papagaio falante 300 reais 81 99888-7766',
    },
  ],
}

// A mesma resposta, como se a IA tivesse caído (plano B: motor local)
export const RESPOSTA_PLANO_B = {
  ...RESPOSTA_DE_EXEMPLO,
  fonte: 'local',
  itens: RESPOSTA_DE_EXEMPLO.itens.map((item) => ({ ...item, confianca: 0.4 })),
}

// Uma conversa sem nenhum anúncio
export const RESPOSTA_SEM_ANUNCIOS = {
  versao_prompt: '1.1',
  fonte: 'ia',
  resumo: { mensagens_lidas: 12, anuncios: 0, para_revisar: 0, ignoradas: 12 },
  itens: [],
}
