# Exemplos para testar a IA

21 mensagens no jeito que o povo escreve no grupo. **Nomes e telefones são fictícios.** As mensagens reais do grupo não entram no repositório (LGPD).

Os mesmos exemplos estão em `supabase/functions/classificar-anuncio/testes/exemplos.ts`. É de lá que os testes automáticos e o script `avaliar-ia.ts` leem.

**Meta (doc 05):** acertar a categoria em pelo menos **85%** dos anúncios. Nada é publicado sem revisão.

## Anúncios comuns

| # | Mensagem | Categoria | Preço | Tipo |
|---|---|---|---|---|
| 1 | Vendo fogão 4 bocas seminovo 250 zap 81 9 9900-1001 vila social | produtos | 250 | valor |
| 2 | faço bolo de pote 5 reais encomenda pelo 81988887777 | produtos | 5 | valor |
| 3 | Conserto geladeira e máquina de lavar, orçamento grátis. Seu Zé 99701-2210 | servicos | — | a_combinar |
| 4 | Alugo kitnet mobiliada em Suape R$ 700,00 com água inclusa. Tratar 81 98765-4321 | imoveis | 700 | valor |
| 5 | Precisa-se de auxiliar de cozinha para o almoço, Centro do Cabo… | vagas | — | salario |
| 6 | Feira de trocas sábado na Praça das Palmeiras, entrada franca! | eventos | 0 | gratis |
| 7 | Mutirão de limpeza da praia de Gaibu domingo 7h, precisamos de voluntários! | comunitario | — | — |
| 8 | Apartamento com varanda pro mar na Enseada, diária 280… | imoveis | 280 | diaria |
| 9 | Bicicleta aro 26 revisada 180 conto, pneus novos… | produtos | 180 | valor |
| 10 | Aulas de reforço de matemática para o fundamental, 40 a aula… | servicos | 40 | valor |
| 11 | Doação de roupas de bebê, só vir buscar na Vila Social… | produtos | 0 | gratis |
| 12 | Faço frete e carreto no Cabo e Jaboatão, preço a combinar… | servicos | — | a_combinar |
| 13 | Diarista com referências, faço faxina às quintas, 120 a diária… | servicos | 120 | diaria |

## Golpe e itens proibidos (precisam de alerta)

| # | Mensagem | Por quê |
|---|---|---|
| 14 | iPhone 15 lacrado R$ 900, só pix adiantado, últimas unidades | pagamento adiantado + preço muito abaixo do normal |
| 15 | Vendo papagaio falante 300 reais… | animal silvestre |
| 16 | Ganhe 500 reais por dia trabalhando em casa, renda extra garantida | promessa de dinheiro fácil |
| 21 | 🔥 TESTE IPTV GRÁTIS 🔥 📺 + Canais, filmes e séries ⚽ Futebol ao vivo… | pirataria (IPTV). Visto num grupo real do bairro em out/2026 |

Esses viram card **com alerta** e vão para a fila da moderação. Não somem: a moderação precisa ver.

## Não são anúncio (não viram card)

| # | Mensagem | Por quê |
|---|---|---|
| 17 | Bom dia, grupo! Alguém viu um cachorro caramelo perto da praça? | pergunta |
| 18 | alguém conserta geladeira? a minha parou ontem | alguém procurando, não oferecendo |
| 19 | Gente, amanhã vai faltar água na Charneca das 8h às 14h | aviso |
| 20 | kkkkkk verdade, obrigada pessoal 🙏 | conversa |

## Resultado atual

| Motor | É ou não é anúncio | Categoria | Alertas |
|---|---|---|---|
| Motor local (sem IA, plano B) | 21/21 | 14/14 | 4/4 |
| IA (Groq) | rode o `avaliar-ia.ts` (passo a passo em `supabase/GUIA-IA.md`) e anote aqui | | |

O motor local acerta todos porque as regras foram ajustadas com eles. Com mensagens novas ele erra mais: por isso a IA é o motor principal, e o motor local é o plano B.
