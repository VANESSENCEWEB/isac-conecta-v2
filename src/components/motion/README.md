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
