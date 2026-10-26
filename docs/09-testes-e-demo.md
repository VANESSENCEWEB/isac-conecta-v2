# 09 · Testes e roteiro da demo

## Testes manuais por fluxo

Rode em um celular de verdade (ou no DevTools, em 390 px). Marque o resultado.

### Visitante
| # | Passo | Esperado | OK? |
|---|---|---|---|
| V1 | Abrir `/` | Vitrine carrega, mostrando primeiro o esqueleto de carregamento | |
| V2 | Tocar em "Serviços" | Só aparecem serviços | |
| V3 | Buscar "fogão" | Aparece o fogão; ao buscar "xyz", aparece o estado "Sem resultados" | |
| V4 | Abrir um anúncio e tocar em WhatsApp | Abre o WhatsApp com a mensagem pronta | |
| V5 | Tocar em + (Publicar) sem login | Aparece "Entre para publicar" | |
| V6 | Denunciar um anúncio | Aparece a confirmação, e a denúncia surge na área do moderador | |
| V7 | Tirar a internet e recarregar | Estado de erro com "Tentar de novo" | |

### Morador
| # | Passo | Esperado | OK? |
|---|---|---|---|
| M1 | Cadastrar sem marcar os Termos | O botão fica desabilitado | |
| M2 | Cadastrar certo e depois sair e entrar | Funciona | |
| M3 | Colar 3 mensagens (1 é pergunta) | A IA monta 2 cards | |
| M4 | Editar um card na Revisão e enviar | Aparece como Pendente (amarelo) em Meus anúncios | |
| M5 | Pelo moderador, pedir ajuste | O morador vê Ajuste (amarelo), com o motivo e a mensagem | |
| M6 | Editar e reenviar | Volta para Pendente | |
| M7 | Encerrar um anúncio | Fica cinza e some da Vitrine | |

### Moderador
| # | Passo | Esperado | OK? |
|---|---|---|---|
| D1 | Morador tenta abrir `/equipe/fila` | É bloqueado | |
| D2 | Aprovar um anúncio | Ele aparece na Vitrine | |
| D3 | Recusar sem mensagem | Não deixa enviar | |
| D4 | Anúncio com 3 denúncias | Sai da Vitrine automaticamente | |

### Segurança (com a chave anon, pelo console ou Postman)
| # | Tentativa | Esperado | OK? |
|---|---|---|---|
| S1 | `select` em anúncios `pendente` sem login | Volta vazio | |
| S2 | Logado, `update anuncios set status='ativo'` | Erro de permissão | |
| S3 | Logado, `update perfis set papel='moderador'` | Erro de permissão | |

## Roteiro da demo (cerca de 5 minutos)

1. **O problema (30 s):** mostrar um print do grupo de WhatsApp bagunçado.
2. **A mágica (1 min 30):** logada como moradora, colar 3 mensagens reais. A IA monta os cards, você corrige um detalhe e envia.
3. **A confiança (1 min):** como moderadora, mostrar a fila e o alerta de golpe, recusar um anúncio com motivo e aprovar outro.
4. **O resultado (30 s):** o anúncio aprovado aparece na Vitrine, e o recusado mostra o motivo para o dono.
5. **A sustentabilidade (1 min):** destaque do comércio (pagamento simulado) e o Painel de impacto com a barra até R$ 2.000.
6. **Fechamento (30 s):** a frase do pitch e os próximos passos (Pix real e o grupo do Cabo usando).

**Plano B:** se a internet ou a IA falharem, tenha um vídeo curto gravado do fluxo e o protótipo navegável do Figma aberto.
