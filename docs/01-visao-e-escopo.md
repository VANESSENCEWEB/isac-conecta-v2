# 01 · Visão e escopo

## O problema

O **ISAC** (Instituto Social e Ambiental do Cabo) é uma associação sem fins lucrativos do Cabo de Santo Agostinho/PE.
- Fundação: julho de 2023.
- Equipe: 6 diretores voluntários e cerca de 10 voluntários eventuais.
- Comunidade: um grupo de WhatsApp com uns 200 moradores.

Dois problemas:

1. **O grupo vira bagunça.** Venda, serviço, vaga, aluguel e aviso ficam todos misturados. O que interessa se perde em minutos, e não dá para buscar.
2. **O ISAC não tem renda fixa.** Vive de doações e rifas, e esse é o maior risco para continuar existindo.

## A solução

Uma plataforma web (pensada primeiro para o celular) com três pilares:

1. **Motor de IA:** a pessoa cola a mensagem do jeito que escreveu no grupo, por exemplo "vendo fogão 4 bocas 250 zap 9 9999". A IA separa a categoria, o título, o preço e o contato, e monta um card organizado.
2. **Modelo de dois lados:** publicar e procurar é **grátis** para moradores. **Comércios pagam** por destaque (mais visibilidade), e essa receita vai para o ISAC. A meta é **R$ 2.000 por mês**.
3. **Painel de impacto:** mostra para o ISAC e para os parceiros quantos anúncios estão no ar, quantos moradores participam e quanto falta para a meta.

**Frase do pitch:** a IA transforma o caos dos grupos de WhatsApp na economia organizada do bairro e converte isso em receita recorrente que sustenta o ISAC.

## Perfis de usuário

| Perfil | Quem é | O que faz |
|---|---|---|
| **Visitante** | Qualquer pessoa, sem login | Vê a vitrine, busca, filtra, abre anúncios, chama no WhatsApp, denuncia |
| **Morador** | Pessoa cadastrada com telefone e senha | Tudo do visitante, mais: publicar com IA, ver os próprios anúncios, editar, encerrar e receber o retorno da moderação |
| **Comércio** | Morador que tem um negócio | Tudo do morador, mais: contratar destaque (simulado) e pedir o selo de verificado |
| **Moderador** | Equipe do ISAC | Aprova, pede ajuste ou recusa anúncios, cuida das denúncias e dos selos, vê o painel de impacto e gerencia usuários e categorias |

## O que entra (MVP)

**Nível 1: essencial (sem isso não há projeto)**
- Vitrine com busca, filtro por categoria e bairro, e ordenação
- Detalhe do anúncio com o botão de WhatsApp
- Cadastro e login com telefone e senha, e aceite dos Termos
- Publicar com IA: colar o texto ou importar o `.txt` do grupo, revisar e enviar para a moderação
- Moderação: fila de anúncios, aprovar, pedir ajuste ou recusar

**Nível 2: se der tempo**
- Meus anúncios, com o retorno da moderação, editar e encerrar
- Denúncias
- Área do comércio: destaque com pagamento simulado e selo de verificado
- Painel de impacto com a barra até R$ 2.000

## O que fica de fora (só documentado como futuro)

- **Leitura automática do WhatsApp.** A API oficial custa dinheiro e exige empresa aprovada, e as bibliotecas não oficiais violam os termos do WhatsApp. Por isso o MVP trabalha com texto colado ou com o arquivo `.txt` exportado.
- Pagamento real por Pix (recorrente)
- Recomendação personalizada ("LocalMatch") e sistema de reputação
- Aplicativo nativo para as lojas

## Pedidos do Ronaldo (ISAC)

- Nada de cadastro complicado, mas o sistema precisa passar confiança. Daí o selo de verificado para comércios.
- Algo como "perto de mim" para achar comércios e parceiros próximos. Daí o filtro de localização e distância.
- Termos de uso deixando claro que a responsabilidade pelo anúncio é de quem publica. O exemplo dele: alguém anunciar droga.
- Um campo para o ISAC dar retorno ao autor quando o anúncio estiver em moderação. Daí os status "Ajuste solicitado" e "Recusado", com motivo e mensagem.
