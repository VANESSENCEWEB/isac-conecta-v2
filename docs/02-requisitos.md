# 02 · Requisitos

Os códigos (RF = requisito funcional, RN = regra de negócio, RNF = requisito não funcional) servem para citar nos commits e nos testes.

## Requisitos funcionais

### Visitante (sem login)

| Código | Requisito |
|---|---|
| RF01 | Ver a **Vitrine** com: saudação, seletor de localização (bairro + raio), categorias, carrossel "Em destaque", faixa "Negocie com segurança" e lista "Perto de você" |
| RF02 | **Buscar** por palavra-chave (título e descrição) |
| RF03 | **Filtrar** por categoria, bairro e distância; **ordenar** por Recentes, Mais perto ou Menor preço; ver os filtros ativos como chips removíveis e o botão "Limpar" |
| RF04 | Ver os **estados** da lista: carregando (esqueleto), sem resultados (com sugestão) e erro (com "Tentar de novo") |
| RF05 | Abrir o **Detalhe** do anúncio: fotos, preço, descrição, quem anunciou (apelido e bairro), aviso de responsabilidade e o botão "Chamar no WhatsApp" |
| RF06 | Ver o Detalhe de **comércio verificado**, com o selo |
| RF07 | **Denunciar** um anúncio: escolher o motivo e escrever um detalhe opcional |
| RF08 | Ver a tela **"Anúncio indisponível"** quando o anúncio foi encerrado ou retirado |
| RF09 | Ao tocar em Publicar, Favoritar ou Meus anúncios sem login, ver a tela **"Entre para publicar"** |
| RF10 | Ler os **Termos de uso** e a **Política de privacidade** |

### Morador

| Código | Requisito |
|---|---|
| RF11 | **Cadastrar** com nome, telefone (com DDD), bairro e senha, aceitando os Termos e a Política (a caixa é obrigatória e tem links) |
| RF12 | **Entrar** com telefone e senha. O link "Esqueci minha senha" abre `/recuperar-senha`: telefone + código de recuperação (D25) + senha nova |
| RF13 | **Publicar · Entrada:** colar o texto livre **ou** importar o `.txt` exportado do grupo |
| RF14 | **Publicar · Processando:** acompanhar as etapas da IA (lendo as mensagens, separando o que é anúncio, extraindo preço, categoria e contato, checando duplicados e possíveis golpes) |
| RF15 | **Publicar · Revisão:** ver os cards que a IA montou, corrigir qualquer campo, marcar quais enviar, aceitar a responsabilidade e enviar para a moderação |
| RF16 | Ver a **Confirmação de envio** |
| RF17 | **Meus anúncios:** abas por status, com o selo colorido de cada um |
| RF18 | Ver o **retorno da moderação**: em "Ajuste solicitado", o motivo, a mensagem e "Editar e reenviar"; em "Recusado", o motivo, a mensagem e "Publicar de novo" |
| RF19 | **Editar** um anúncio. Ao salvar, ele volta para `pendente` |
| RF20 | **Encerrar** (vendido ou concluído) ou **excluir** um anúncio, com confirmação |
| RF21 | Ver o **Detalhe do próprio anúncio**, com status e ações |
| RF22 | **Perfil:** dados, favoritos, sair da conta e excluir a conta |
| RF23 | **Favoritar** anúncios (o coração) |

### Comércio (nível 2)

| Código | Requisito |
|---|---|
| RF24 | **Área do comércio:** plano Grátis e plano Destaque lado a lado, com o que cada um inclui e o aviso "o ISAC não garante número de contatos nem de vendas" |
| RF25 | **Contratar destaque:** resumo (anúncio, plano, período, valor), Pix simulado (QR code e "copiar código"), selo "Ambiente de teste" e a caixa obrigatória "Li e aceito o Termo de Destaque e a Política de privacidade". O botão Pagar fica desabilitado até a caixa ser marcada |
| RF26 | **Destaque em análise / ativado:** primeiro aparece "Em análise" (a moderação revisa) e, depois de aprovado, a confirmação com a validade e o botão "Baixar comprovante" |
| RF27 | **Status do destaque no perfil:** Em análise, Ativo, Expirado ou Removido; dias que faltam; "Renovar"; histórico de pagamentos |
| RF28 | **Pedir selo de verificado:** nome do comércio, endereço do ponto e Instagram ou foto da fachada |
| RF29 | **Acompanhar o pedido do selo:** Em análise, Aprovado ou Recusado (com o motivo) |

### Moderador

| Código | Requisito |
|---|---|
| RF30 | **Entrar** na área da equipe (só contas com o papel `moderador`) |
| RF31 | **Fila de moderação:** anúncios `pendente`, do mais antigo para o mais novo, com alerta de possível golpe ou duplicado |
| RF32 | **Analisar** o anúncio: ver o texto original ao lado do card montado pela IA e escolher Aprovar, Pedir ajuste ou Recusar |
| RF33 | **Motivo da decisão:** escolher o motivo da lista e escrever uma mensagem ao anunciante (obrigatória em Recusar e em Pedir ajuste) |
| RF34 | **Denúncias:** lista das abertas com o número de denúncias de cada anúncio, e as ações "Manter no ar" e "Retirar do ar" |
| RF35 | **Pedidos de selo:** ver os dados enviados, aprovar ou recusar com motivo |
| RF36 | **Painel de impacto:** anúncios ativos, fila, denúncias abertas, novos moradores, receita com destaque comparada à meta de R$ 2.000 e as categorias mais procuradas (só números somados) |
| RF37 | **Usuários:** buscar, filtrar, enviar aviso, suspender e reativar |
| RF38 | **Categorias:** ligar e desligar, mudar a ordem, criar nova categoria |

## Regras de negócio

| Código | Regra |
|---|---|
| RN01 | Todo anúncio novo ou editado entra como **`pendente`** e só aparece na vitrine como **`ativo`** |
| RN02 | Ciclo do status: `pendente` → `ativo` / `ajuste` / `recusado`; `ajuste` → (editar) → `pendente`; `ativo` → `encerrado` (pelo dono) ou → `recusado` (moderador retira) |
| RN03 | Preço vazio aparece como **"A combinar"**; preço 0 aparece como **"Grátis"**; vaga sem salário aparece como **"Salário a combinar"** |
| RN04 | Anúncios iguais (mesmo autor e texto muito parecido) são **agrupados**, e o card mostra "N anúncios iguais agrupados" |
| RN05 | A IA **nunca publica sozinha**. Ela só sugere, a pessoa revisa e a moderação aprova |
| RN06 | Destaque só fica `ativo` depois da revisão da moderação. Pode ser **retirado na hora** se houver denúncia consistente |
| RN07 | O selo "Verificado" significa "o ISAC conhece quem anuncia". **Não** garante o produto nem o serviço |
| RN08 | Categorias iniciais: Produtos, Serviços, Imóveis, Vagas, Eventos, Comunitário |
| RN09 | Um anúncio com denúncias abertas de 3 ou mais contas diferentes sai da vitrine automaticamente até a moderação decidir (denúncia de visitante vai para a equipe, mas não conta aqui; D20) |
| RN10 | Usuário suspenso não publica nem edita até a data de fim da suspensão |
| RN11 | O aceite dos Termos guarda a data e a versão (`aceitou_termos_em`, `versao_termos = "1.0"`) |

## Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF01 | **Mobile first:** tela base de 390 px e funcionando bem a partir de 320 px |
| RNF02 | **Acessibilidade:** WCAG AA, alvos de 44 px e `aria-label` nos ícones |
| RNF03 | **Desempenho:** lista paginada (20 por vez, "Ver mais anúncios") e fotos comprimidas antes do upload |
| RNF04 | **Segurança:** RLS em todas as tabelas e chaves só no servidor (ver [07](07-seguranca-e-lgpd.md)) |
| RNF05 | **LGPD:** coletar o mínimo de dados, permitir excluir a conta e não mostrar o telefone de quem não anunciou |
| RNF06 | **Heurísticas de Nielsen:** status visível, mensagens de erro claras, confirmação antes de ações destrutivas e "Cancelar" sempre disponível |
