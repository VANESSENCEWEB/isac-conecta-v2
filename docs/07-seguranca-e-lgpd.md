# 07 · Segurança e LGPD

Use esta lista **ao final de cada etapa**. Item que não se aplica ainda fica sem marcar.

## Chaves e configuração
- [ ] `.env` está no `.gitignore` e **nunca** foi commitado (confira com `git log -- .env`)
- [ ] `.env.example` tem só os nomes das variáveis, sem valores
- [ ] O front usa **só** `VITE_SUPABASE_ANON_KEY`
- [ ] A `service_role` e a chave da IA existem **só** como *secrets* das Edge Functions
- [ ] Se uma chave vazar: gerar outra no painel na hora e apagar a antiga

## Banco
- [ ] RLS **ligado em todas** as tabelas (no Supabase: Database → Tables → coluna RLS)
- [ ] Testado: visitante **não** consegue ver anúncios `pendente` (teste com a chave anon)
- [ ] Testado: morador **não** consegue mudar o status para `ativo`
- [ ] Testado: morador **não** consegue editar o anúncio de outra pessoa
- [ ] Testado: só o moderador lê `denuncias` e `moderacao_log`
- [ ] Morador **não** consegue mudar o próprio `papel` para `moderador`
- [ ] Rodar o **Security Advisor** do Supabase e resolver os avisos

## Front-end
- [ ] Nenhum `dangerouslySetInnerHTML`
- [ ] Link do WhatsApp com `encodeURIComponent`
- [ ] Fotos: só imagens (jpg, png, webp), até 5 MB, comprimidas antes do envio
- [ ] Nada de dado pessoal no `console.log`
- [ ] Mensagens de erro não mostram detalhes técnicos para o usuário

## Edge Functions
- [ ] Conferem o token antes de qualquer coisa
- [ ] Limitam o tamanho da entrada
- [ ] Validam o JSON da IA antes de devolver
- [ ] `denunciar` limita a 5 denúncias por pessoa ou IP por hora

## LGPD
- [ ] Coletar só o necessário: nome (apelido), telefone, bairro e senha
- [ ] Aceite dos Termos e da Política com data e versão salvas
- [ ] O telefone aparece **só** no botão de WhatsApp dos anúncios da própria pessoa, nunca numa lista
- [ ] Importação do `.txt`: nomes e telefones de terceiros removidos **antes** de ir para a IA
- [ ] Morador importando o `.txt` (D16): só as mensagens que ele escolheu como suas vão para a IA; o WhatsApp do anúncio é o da conta (testado em `supabase/testes/whatsapp_testes.sql`)
- [ ] Convites (D15): o anúncio de outra pessoa só vai ao ar com o sim dela; um convite por pessoa; "responda SAIR" em toda mensagem; dados do convite apagados na resposta ou em 7 dias (testado em `supabase/testes/convites_testes.sql`)
- [ ] "Excluir minha conta" apaga o perfil e os anúncios (ou os anonimiza)
- [ ] Documentos do pedido de selo ficam visíveis **só** para a equipe
- [ ] Painel de impacto mostra **só** números somados
- [ ] Política de privacidade cita os dados do comércio (nome do responsável, telefone, CNPJ se houver) **antes** de existir cobrança real

## Responsabilidade (pedido do ISAC)
- [ ] Aviso no Cadastro: "espaço comunitário; anúncios são responsabilidade de quem publica"
- [ ] No Publicar: aviso fixo de responsabilidade e o quadro "O que é proibido anunciar"
- [ ] No Detalhe: quem anunciou (apelido + bairro), aviso de responsabilidade e "Denunciar anúncio"
- [ ] Os textos legais devem ser revisados por alguém da área jurídica antes do uso real. **Não citar leis ou decretos sem conferir a fonte oficial.**
