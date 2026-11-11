# Motion da IA · tela Processando

A tela que aparece enquanto a IA organiza a conversa do grupo (Publicar anúncio · passo 2 de 3). Ela segue o Figma, página **"✨ Motion IA · proposta"**: o robozinho com broto, o painel verde com o fundo "aurora", as mensagens virando cards e os contadores subindo.

## Ver funcionando (sem login e sem IA)

```bash
npm run dev
```

Abra **http://localhost:5173/demo-motion.html** e troque os cenários no topo:

| Cenário | O que mostra |
|---|---|
| IA responde em 1 s | O caminho feliz: mensagens entram, a IA lê, os cards nascem. No final, toque em **"7 conversas ignoradas · Conferir"** e marque o sofá como **É anúncio** |
| IA demora 6 s | A espera: bolhas cinzas com brilho e frases do "log" trocando |
| IA fora do ar (plano B) | Aviso de que os anúncios vieram das regras do app |
| Conversa sem anúncios | Final sem cards, com "Voltar e tentar de novo" |
| Erro de conexão | Só a mensagem e os botões "Tentar de novo" e "Cancelar" |

Para testar o "reduzir movimento": no Chrome, **F12** → **⋮** → **More tools** → **Rendering** → **Emulate CSS media feature prefers-reduced-motion: reduce**.

## Como usar na página de Publicar (Etapa 7)

```jsx
import ProcessandoIA from '../components/motion/ProcessandoIA.jsx'
import { classificarTexto } from '../services/ia.js'

// 1. Ao tocar em "Analisar", mostre a tela Processando e chame a função:
const { resultado, erro } = await classificarTexto(texto)

// 2. A tela recebe a resposta quando ela chegar (null enquanto espera):
<ProcessandoIA
  resultado={resultado}     // null = ainda esperando
  erro={erro || null}
  onRevisar={(r) => irParaRevisao(r.itens)}
  onCancelar={() => voltarParaEntrada()}
  onTentarDeNovo={() => analisarDeNovo()}   // também é o "Analisar de novo" do final
/>
```

O `onRevisar` recebe a resposta **já com os anúncios que a pessoa incluiu à mão** (etiqueta "Você incluiu", campo `incluido_manual: true`). A tela de Revisão não precisa fazer nada a mais.

## Os arquivos

| Arquivo | O que faz |
|---|---|
| `ProcessandoIA.jsx` | A tela inteira. Controla as fases: esperando → reproduzindo → checando → pronto (ou erro) |
| `roteiro.js` | A lógica pura: ordem da animação, contadores, etiquetas, máscara do telefone |
| `roteiro.test.js` | 8 testes da lógica (`node --test src/components/motion/roteiro.test.js`) |
| `RoboIA.jsx` | O robô do Figma em SVG. Estados `lendo` e `pronto`, e o "pulinho" a cada card |
| `BolhaMensagem.jsx` | Uma mensagem do grupo. Destaca preço e contato, com o telefone mascarado |
| `CardMontado.jsx` | O card que a IA montou, com a etiqueta (golpe, repetido, você incluiu, confira…) |
| `ConversasIgnoradas.jsx` | A lista do que ficou de fora, com o motivo e o botão **É anúncio** |
| `ContadorAnimado.jsx` | Número que "conta" até o valor, sem tremer |
| `EtapasIA.jsx` | As barrinhas Ler · Separar · Extrair · Checar |
| `usePrefereMenosMovimento.js` | Diz se o aparelho pediu para reduzir as animações |
| `demo/` | A página de demonstração (não entra no app) |

## As decisões, em português

- **Nada é inventado.** A função devolve tudo de uma vez. Enquanto ela trabalha, a tela mostra a espera (sem números falsos: os contadores mostram "—"). Quando a resposta chega, a tela "reproduz" até 4 itens **reais**, um por um, e depois mostra o resto. Se houver um golpe mais para o fim da lista, ele entra na animação, porque é o que mais chama atenção.
- **A IA não decide sozinha (RN05):** no final, a pessoa pode **conferir as conversas ignoradas**, cada uma com o motivo ("conversa comum" ou "a IA achou que não é anúncio"), e tocar em **É anúncio**: a função analisa só aquela mensagem e o card entra com a etiqueta "Você incluiu". O **"Analisar de novo"** refaz tudo (quando a IA estava fora do ar, aparece "Tentar de novo com a IA").
- **Rápido para quem tem pressa:** o botão "Ver resultado agora" pula a animação (heurística de Nielsen: controle do usuário).
- **Leve no celular:** as animações mexem só em `transform` e `opacity`. As barras crescem com `scaleX`, não com `width`.
- **Reduzir movimento:** com a opção ligada no aparelho, a tela vai direto para o resultado e nada se mexe.
- **Acessível:**
  - os leitores de tela ouvem só as mudanças de fase (`aria-live`), não cada mensagem;
  - no final, o foco vai para o botão "Revisar";
  - os contadores usam `<dl>` (rótulo e valor).
- **Privacidade:** o telefone aparece com o fim escondido (`9 9701-••••`) na bolha e nos chips. Assim dá para apresentar com mensagens reais sem expor contatos.
- **Sem cor em hexadecimal nos componentes:** as cores vêm dos tokens. As cores próprias do robô ficam em variáveis `--robo-...` no `RoboIA.css`.


---

# Motion "Confirmar o WhatsApp" (aviso do /publicar)

Aparece para quem ainda não confirmou o WhatsApp, no lugar do passo 1 do `/publicar`. Mostra em 11,2 s: a pessoa manda o código pelo WhatsApp, a mensagem vira um envelope, atravessa o bairro e chega no cartão do Instituto ISAC. Lá ela cai na caixa de entrada, o código é conferido ("CÓDIGO CONFERIDO") e vira "Verificado pelo ISAC", terminando em "WhatsApp confirmado · Pronto para anunciar". Depois segura a cena final por 1,5 s e recomeça.

**Dois formatos** (o componente escolhe sozinho, com `useTelaLarga`): *retrato* 900 × 1000 no celular e *largo* 2200 × 1000 no computador (banner no alto da página). Os dois ficam em `linhaDoTempo.js` (`FORMATO_RETRATO` e `FORMATO_LARGO`); para criar outro formato, copie um deles e mude as medidas.

## Ver funcionando (sem login)

```bash
npm run dev
```

Abra **http://localhost:5173/demo-confirmacao.html** e redimensione a janela (ou use o modo celular do navegador, F12 → ícone de celular) para ver o layout de computador e o de celular.

## Como usar

```jsx
import FluxoConfirmacao from '../../components/motion/FluxoConfirmacao.jsx'

<FluxoConfirmacao />   // não recebe propriedades
```

Já está ligado em `src/pages/publicar/AvisoConfirmarTelefone.jsx`.

## Como funciona por dentro

- O desenho é um `<canvas>` com proporção fixa **9:10**, que ocupa a largura do cartão no celular e a coluna da direita no computador (máximo 520 px). Ele se redimensiona sozinho (`ResizeObserver`) e fica nítido em telas retina.
- **Cada quadro é uma função do tempo:** `desenharQuadro(ctx, t, paleta)` sempre pinta o mesmo desenho para o mesmo `t`. Não guarda nada entre quadros, não usa `Math.random` (as casas são sorteadas com semente fixa). Por isso pausar, recomeçar e redimensionar nunca "quebram" a animação.
- O componente `FluxoConfirmacao.jsx` só cuida do **relógio** (`requestAnimationFrame`), da pausa e do tamanho.
- As cores vêm dos **tokens** (`tokens.css`, com os novos `--ilus-*` da ilustração) lidos por `paleta.js`. Nada de hexadecimal no código.

## Acessibilidade e desempenho

- O desenho é só ilustração (`aria-hidden`); um resumo em texto fica para o leitor de tela.
- Botão de pausar de 44 px.
- "Reduzir movimento" (do aparelho ou do menu Acessibilidade): mostra só a cena final, parada, sem relógio.
- Só anima quando está visível na tela (`IntersectionObserver`) e limita o salto do tempo se a aba ficou escondida.

## Os arquivos (`fluxoConfirmacao/`)

| Arquivo | O que faz |
|---|---|
| `linhaDoTempo.js` | Lógica pura: tempos, câmera, caminho do envelope, suavizações e o sorteio com semente |
| `linhaDoTempo.test.js` | 7 testes (`node --test src/components/motion/fluxoConfirmacao/linhaDoTempo.test.js`) |
| `paleta.js` | Lê as cores dos tokens e entrega para o desenho |
| `desenhosBase.js` | Ferramentas pequenas: retângulo redondo, texto, ícone do WhatsApp, check |
| `cenario.js` | Sol, nuvens, casinhas, mar e areia (com paralaxe) |
| `celular.js` | Cena 1: celular, digitando e enviando |
| `envelope.js` | Cenas 2 e 3: envelope, rastro, caminho pontilhado e casinhas |
| `instituto.js` | Cena 4: cartão do Instituto ISAC (caixa de entrada, conferindo o código, carimbo e selo "Verificado pelo ISAC") |
| `sucesso.js` | Cena 5: "WhatsApp confirmado · Pronto para anunciar" |
| `desenharQuadro.js` | Junta tudo e pinta um quadro |

## Para ajustar

- **Duração dos trechos:** os segundos de cada cena estão nos arquivos de cada cena (ex.: o envelope sai em 2 s em `envelope.js`; a câmera em `linhaDoTempo.js`).
- **Cores da ilustração:** são os tokens `--ilus-*` em `tokens.css`.
- **Texto da mensagem enviada:** `MENSAGEM` em `celular.js` (igual ao que o app monta na tela Confirmar telefone).
