# 05 · Motor de IA

> **Implementado na Etapa 7** em `supabase/functions/classificar-anuncio/`. Passo a passo, contrato com o front e testes em [supabase/GUIA-IA.md](../supabase/GUIA-IA.md). O prompt em uso é a **versão 1.1** (`prompt.ts`); a versão 1 abaixo fica como histórico.

## O que ele faz

Transforma texto informal em anúncios organizados.

**Entrada** (colada pelo morador):
```
vendo fogão 4 bocas seminovo 250 zap 81 9 9999-0000 vila social
alguém conserta geladeira? (ignorar, é pergunta)
faço bolo de pote 5 reais encomenda pelo 81988887777
```

**Saída** (lista de rascunhos para a tela de Revisão):
```json
[
  {
    "eh_anuncio": true,
    "categoria": "produtos",
    "titulo": "Fogão 4 bocas seminovo",
    "descricao": "Fogão 4 bocas seminovo.",
    "preco": 250,
    "tipo_preco": "valor",
    "whatsapp": "81999990000",
    "bairro": "Vila Social",
    "alerta": null,
    "confianca": 0.93
  },
  {
    "eh_anuncio": true,
    "categoria": "produtos",
    "titulo": "Bolo de pote sob encomenda",
    "preco": 5,
    "tipo_preco": "valor",
    "whatsapp": "81988887777",
    "bairro": null,
    "alerta": null,
    "confianca": 0.88
  }
]
```
A pergunta sobre a geladeira volta com `"eh_anuncio": false` e **não** vira card.

## Onde ele roda

A Edge Function `supabase/functions/classificar-anuncio/index.ts` faz, nesta ordem:

1. Confere o token: **só quem está logado** pode usar.
2. Limita a entrada a **8.000 caracteres** por chamada (para não estourar o custo).
3. Se for um `.txt` do WhatsApp, **separa as mensagens** (formato `dd/mm/aaaa hh:mm - Nome: mensagem`) e **remove nomes e telefones de terceiros**, mantendo só o conteúdo.
4. Chama a IA com o prompt abaixo, pedindo **somente JSON**.
5. **Valida** cada item:
   - a categoria está entre as 6;
   - o preço é um número ou null;
   - o WhatsApp tem 10 ou 11 dígitos;
   - o título tem até 80 caracteres.
   O que vier inválido é corrigido para null ou descartado.
6. Checa **duplicados**, comparando com os anúncios do mesmo autor nos últimos 30 dias.
7. Devolve a lista. **Não grava nada no banco**: quem grava é o front, depois da revisão da pessoa.

## Prompt (versão 1)

```
Você organiza classificados de um bairro do Cabo de Santo Agostinho/PE.
Recebe mensagens informais de WhatsApp. Para CADA mensagem, responda um item JSON.

Regras:
- eh_anuncio = true só se alguém oferece produto, serviço, imóvel, vaga ou evento.
  Perguntas, avisos, conversas e correntes => eh_anuncio = false.
- categoria: uma de [produtos, servicos, imoveis, vagas, eventos, comunitario].
- titulo: curto e claro, até 80 caracteres, com a primeira letra maiúscula, sem emojis.
- preco: número em reais ou null. "250", "R$250,00", "250 conto" => 250.
  "a combinar" => null. "grátis"/"doação" => 0.
- tipo_preco: valor | a_combinar | gratis | diaria | salario.
- whatsapp: só dígitos com DDD, ou null. Se não tiver DDD, assuma 81.
- bairro: se citado, senão null.
- alerta: preencha se houver sinal de golpe (pagamento adiantado, preço muito
  abaixo do normal, pedido de dados bancários) ou se o item for proibido
  (drogas, armas, remédio controlado, animais silvestres). Senão null.
- confianca: 0 a 1.
Nunca invente informação que não está na mensagem.
Responda APENAS com um array JSON válido, sem texto antes ou depois.
```

## Custo e limites

- Use um modelo **pequeno e barato**: é uma tarefa simples de extração.
- Guarde o prompt em `supabase/functions/classificar-anuncio/prompt.ts` com número de versão. Quando mudar o prompt, troque a versão.
- **Plano B, se a IA falhar ou a chave acabar:** o **motor local** (`motor-local.ts`, regras sem IA) monta os rascunhos com preço, WhatsApp, categoria e alertas, e a resposta avisa `"fonte": "local"`. A tela de Revisão continua funcionando.
- **Serviço de IA:** Groq, no plano grátis (decisão D14). Qualquer serviço no formato OpenAI funciona trocando os secrets `LLM_BASE_URL` e `LLM_MODEL`.
- **Pré-filtro:** conversa comum é descartada pelo motor local antes de ir para a IA. Economiza chamadas e protege dados.

## Como testar

O arquivo `docs/exemplos-ia.md` (criado na Etapa 7) terá 20 mensagens reais (anonimizadas) com a resposta esperada. A meta é acertar a categoria em pelo menos **85%** dos casos e nunca publicar sem revisão.
