# 10 · Decisões tomadas

Registro do que já foi decidido e do porquê. Para mudar alguma decisão, adicione uma nova entrada explicando o motivo (não apague a antiga).

| # | Data | Decisão | Por quê |
|---|---|---|---|
| D01 | set/2026 | **Não integrar com a API do WhatsApp.** O MVP usa texto colado ou o `.txt` exportado do grupo | A API oficial custa dinheiro e exige empresa aprovada; as bibliotecas não oficiais violam os termos. O Ronaldo aprovou o raciocínio |
| D02 | set/2026 | **Importar o `.txt` do grupo**, além de colar o texto | Proposta aprovada pelo instrutor; mostra a IA trabalhando em volume |
| D03 | set/2026 | **Filtro de golpe e de duplicados** na IA | Proposta aprovada; passa confiança |
| D04 | set/2026 | **Dois lados:** grátis para quem procura e publica, pago para o comércio que quer destaque | Gera receita recorrente para o ISAC (meta de R$ 2.000/mês) |
| D05 | 15/out/2026 | **Login com telefone e senha**, sem e-mail, sem SMS e sem login social | Simples para o público do bairro; SMS custa dinheiro |
| D06 | out/2026 | **Todo anúncio passa pela moderação** | Pedido do ISAC; o anunciante recebe o motivo e a mensagem |
| D07 | out/2026 | **A responsabilidade é de quem publica**, com aviso no Cadastro, no Publicar e no Detalhe | Pedido do Ronaldo (exemplo: alguém anunciar droga) |
| D08 | out/2026 | **Pagamento do destaque simulado** nesta versão, com o selo "Ambiente de teste" | Sem cobrança real até haver Termo de Destaque revisado e Política atualizada |
| D09 | out/2026 | **Selo "Verificado" = o ISAC conhece quem anuncia**; não garante o produto | Evita prometer o que o ISAC não controla |
| D10 | out/2026 | **v2 em um repositório só (React + Supabase)**, separada dos repositórios do grupo | Para estudo e como plano B; o grupo segue com a API em NestJS e o front separado |
| D11 | out/2026 | Cores dos status: Pendente azul, Ajuste amarelo, Ativo verde, Recusado vermelho, Encerrado cinza | Revisão de design de 15/out |
| D12 | out/2026 | Visual "Vizinhança vibrante" (Bricolage Grotesque + DM Sans) e a logo da vitrine | Modernização do design; a logo do pino de localização foi descartada |
| D13 | 20/out/2026 | **Dados privados em tabelas separadas:** `perfis_privados`, `anuncio_texto_original` e `anuncio_alerta_ia` | O RLS protege linhas, não colunas. Na mesma tabela, quem visse o anúncio ativo veria o texto colado (com telefones de terceiros) e o alerta de golpe |
| D17 | 21/out/2026 | **A IA é grátis para o morador, com limite justo de 10 análises por dia.** Passou do limite, o app usa o motor de regras e a pessoa continua publicando (nada trava). Moderação e comércio verificado não têm limite. O **Plano Comércio** (pago, Etapa 10) ganha o **"Melhorar com IA"**: a IA sugere título, descrição e o que falta no anúncio, e a pessoa escolhe o que aceita | Cobrar do morador esvaziaria a vitrine, que é o que dá valor ao destaque pago (D04). O limite protege a cota grátis da Groq. "Melhorar com IA" custa quase nada e é um motivo claro para o comércio pagar |
| D16 | 21/out/2026 | **O morador só publica o que é dele.** Ao importar o .txt, o app pergunta "Qual desses é você?" e manda para a IA só as mensagens dessa pessoa (a leitura é feita no celular). O WhatsApp do anúncio do morador é sempre o telefone da conta (o banco garante); comércio verificado pode usar o número da loja | Ninguém publica anúncio ou número de outra pessoa. As mensagens dos outros nem saem do aparelho (LGPD) e a IA gasta menos. Os anúncios dos outros ficam com o ISAC, pelos convites (D15) |
| D15 | 21/out/2026 | **Convites: o anúncio importado do grupo só vai ao ar quando o dono confirma.** O ISAC importa a conversa, cada anúncio vira um convite (fora da vitrine), e um voluntário manda o link pelo WhatsApp Business do ISAC, um por pessoa, com "responda SAIR". Sem resposta em 7 dias, o rascunho é apagado | LGPD (o telefone é dado pessoal; o dono decide), o termo de uso só vale para quem aceitou, e cada convite traz um vendedor para o app (renda para o ISAC). Envio automático em massa fica de fora: a API oficial exige autorização prévia de quem recebe e cobra por mensagem, e os robôs não oficiais violam os termos (D01) |
| D14 | 20/out/2026 | **IA: Groq no plano grátis** (`llama-3.3-70b-versatile`), pelo formato OpenAI, com o motor local de regras como plano B | Grátis, sem cartão e não usa os dados para treinar no plano grátis (o Gemini grátis usa). Trocar de serviço é só mudar os secrets |
