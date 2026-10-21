# Conversa de exemplo para a demonstração

`conversa-exemplo.txt` é uma conversa de grupo **fictícia** (nomes e telefones inventados), no **formato exato** do arquivo que o WhatsApp do iPhone exporta (copiado de uma exportação real do grupo do bairro, em out/2026):

- os avisos do WhatsApp aparecem com o **nome do grupo** como autor ("As mensagens temporárias foram ativadas…");
- os caracteres invisíveis do WhatsApp estão lá (`‎`), como no arquivo de verdade;
- foto anexada aparece como `<anexado: ...jpg>`;
- mensagens com várias linhas.

## O que tem nela (25 mensagens + 2 avisos do WhatsApp)

| Tipo | Exemplos |
|---|---|
| Anúncios | fogão, bolo de pote (3 linhas), conserto de geladeira, roupas da Lojinha da Bia (com foto), vaga de auxiliar de cozinha, feira de trocas, kitnet, diarista, mutirão, bicicleta, aula de reforço, apartamento, reunião da associação |
| Repetidos | o fogão e o conserto de geladeira aparecem duas vezes |
| Golpe | iPhone 15 "só pix adiantado" |
| Item proibido | TV box desbloqueada (pirataria) |
| Anúncio escondido | o sofá "pra passar adiante" (bom para mostrar o **É anúncio** nas conversas ignoradas) |
| Conversa comum | bom dia, cachorro perdido, pedido de conserto, falta de água, "kkkkkk" |

## O que o motor local (sem IA) tira dela

17 anúncios, 2 para revisar (golpe do iPhone e TV box pirata) e 8 conversas ignoradas, entre elas o sofá. Com a IA ligada o resultado pode mudar um pouco: a IA costuma achar o sofá sozinha.

## Como usar na apresentação

1. No app, entre como morador e toque em **Anunciar**.
2. Escolha **Importar conversa (.txt)** e selecione `docs/demo/conversa-exemplo.txt`.
3. A tela Processando mostra a IA lendo, e depois os cards, o golpe e o item proibido.
4. No final, toque em **conversas ignoradas · Conferir** e marque o sofá como **É anúncio**.

> **Conversas reais do grupo não entram no repositório** (LGPD). Para testar com uma exportação de verdade, importe direto do seu computador, sem salvar o arquivo no projeto.
