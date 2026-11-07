// =============================================================================
// TEXTOS LEGAIS DO ISAC CONECTA (Termos de uso, Política de privacidade e
// Termo de Destaque). Versão 1.1, de 7 de novembro de 2026, igual ao Figma
// "🖥️ Termos de uso · Desktop", "🖥️ Política de privacidade · Desktop" e
// "🖥️ Termo de Destaque · Desktop".
//
// Como ler este arquivo:
//   • cada documento tem título, versão, texto de abertura e uma lista de seções;
//   • cada seção tem um id (vira o endereço #id, usado no índice "Nesta página"),
//     um título e uma lista de blocos;
//   • cada bloco tem um tipo: paragrafo, lista, tabela, atencao ou planos.
//   • **texto entre dois asteriscos** aparece em negrito. Isso é feito por
//     src/utils/textoComNegrito.js, sem HTML (nada de dangerouslySetInnerHTML).
//
// Se mudar um texto de forma importante, suba a versão aqui E em
// VERSAO_TERMOS (src/services/auth.js), para o cadastro guardar a versão certa.
// =============================================================================

// Versão e data que aparecem no topo dos três documentos.
export const VERSAO_TEXTOS_LEGAIS = '1.1'
const LINHA_DA_VERSAO = 'Versão 1.1 · Atualizado em 7 de novembro de 2026'

// Atalhos para escrever os blocos com menos repetição.
// Cada um recebe o conteúdo e devolve o objeto do bloco.
const paragrafo = (texto) => ({ tipo: 'paragrafo', texto })
const lista = (...itens) => ({ tipo: 'lista', itens })
const tabela = (colunas, linhas) => ({ tipo: 'tabela', colunas, linhas })
const atencao = (titulo, conteudo) => ({ tipo: 'atencao', titulo, ...conteudo })
const planos = (...itens) => ({ tipo: 'planos', planos: itens })

// Frase usada no lugar do e-mail/WhatsApp, enquanto o ISAC não confirma os contatos oficiais.
const CANAL_DE_CONTATO = 'pelo canal **Fale com o ISAC**, no menu e no rodapé do site'

// -----------------------------------------------------------------------------
// TERMOS DE USO
// -----------------------------------------------------------------------------
const TERMOS = {
  titulo: 'Termos de uso',
  versao: LINHA_DA_VERSAO,
  abertura:
    'Bem-vindo ao ISAC Conecta, a vitrine on-line da economia do bairro. Ao criar uma conta ou publicar um anúncio, você declara que leu e aceita estes Termos e a nossa Política de privacidade. Se não concordar, não use a plataforma.',
  secoes: [
    {
      id: 'quem-somos',
      titulo: '1. Quem somos',
      blocos: [
        paragrafo('O ISAC Conecta é mantido pelo Instituto Social e Ambiental do Cabo (ISAC), associação civil sem fins econômicos, CNPJ 52.857.013/0001-85, com sede em Cabo de Santo Agostinho/PE.'),
        paragrafo('A plataforma organiza anúncios de produtos, serviços, empregos, imóveis, eventos e oportunidades comunitárias, para que moradores e comércios locais se encontrem com mais facilidade.'),
      ],
    },
    {
      id: 'o-que-faz',
      titulo: '2. O que a plataforma faz e o que não faz',
      blocos: [
        lista(
          'O ISAC Conecta só aproxima as pessoas. Toda negociação, pagamento e entrega acontece direto entre quem anuncia e quem se interessa, fora da plataforma.',
          'O ISAC não vende, não compra, não intermedeia pagamentos e não é parte de nenhum negócio feito por meio dos anúncios.',
          'O ISAC não garante a qualidade, a segurança, a legalidade ou a existência do que é anunciado, nem que as pessoas cumprirão o que combinaram.',
        ),
      ],
    },
    {
      id: 'quem-pode-usar',
      titulo: '3. Quem pode usar',
      blocos: [
        lista(
          '**Consultar a vitrine:** qualquer pessoa, sem cadastro.',
          '**Publicar anúncios:** pessoas com 18 anos ou mais, que se cadastram com nome e telefone verdadeiros.',
          'Cada pessoa é responsável por manter seus dados corretos e por tudo que acontece na sua conta.',
        ),
      ],
    },
    {
      id: 'responsabilidade',
      titulo: '4. Responsabilidade de quem anuncia',
      blocos: [
        paragrafo('Ao publicar, você é o único responsável pelo seu anúncio e pela negociação. Isso inclui:'),
        lista(
          'a veracidade das informações (descrição, preço, fotos, estado do produto, condições da vaga ou do serviço);',
          'ter o direito de vender, alugar, doar ou oferecer o que está anunciando;',
          'cumprir as leis que se aplicam ao que você oferece (por exemplo, leis trabalhistas para vagas de emprego e leis do consumidor para comércios);',
          'qualquer dano, prejuízo ou problema causado a outras pessoas pelo seu anúncio ou pela sua negociação.',
        ),
        paragrafo('A aprovação de um anúncio pela moderação **não transfere essa responsabilidade ao ISAC.**'),
      ],
    },
    {
      id: 'proibido',
      titulo: '5. O que é proibido anunciar',
      blocos: [
        paragrafo('É proibido publicar anúncios de:'),
        lista(
          'drogas e substâncias ilegais, e objetos para o seu consumo;',
          'armas de fogo, munição, explosivos e armas brancas de uso restrito;',
          'medicamentos que exigem receita, anabolizantes e produtos de saúde sem registro na Anvisa;',
          'bebidas alcoólicas e cigarros (inclusive eletrônicos) para menores de 18 anos;',
          'animais silvestres ou em extinção, e venda de animais sem as condições exigidas por lei;',
          'produtos roubados, furtados, falsificados ou pirateados;',
          'documentos, dados pessoais de terceiros, contas, senhas ou listas de contatos;',
          'conteúdo adulto, sexual ou de exploração de qualquer tipo;',
          'apostas, rifas sem autorização, pirâmides financeiras, "dinheiro fácil" e qualquer golpe;',
          'serviços ilegais ou que exijam habilitação que o anunciante não tem;',
          'conteúdo que discrimine por raça, cor, origem, religião, gênero, orientação sexual, idade ou deficiência, ou que incentive violência ou ódio;',
          'vagas de emprego falsas, que cobrem do candidato ou que ofereçam condições ilegais.',
        ),
        paragrafo('Também é proibido publicar o mesmo anúncio várias vezes, usar dados de outra pessoa e enviar mensagens feitas para enganar o sistema de organização automática.'),
      ],
    },
    {
      id: 'moderacao',
      titulo: '6. Moderação',
      blocos: [
        lista(
          'Todo anúncio novo passa pela moderação do ISAC antes de aparecer na vitrine.',
          'Um sistema automático (inteligência artificial) organiza o texto e pode marcar anúncios como suspeitos ou repetidos. Quem decide é sempre uma pessoa da equipe do ISAC.',
          'O ISAC pode, a qualquer momento e sem aviso prévio, aprovar, recusar ou pedir ajustes em um anúncio, informando o motivo; remover anúncios já publicados que descumpram estes Termos; e suspender ou bloquear contas que descumpram estes Termos.',
          'A moderação é uma verificação simples e não é garantia de que o anúncio é verdadeiro ou seguro.',
        ),
      ],
    },
    {
      id: 'whatsapp',
      titulo: '7. Anúncios vindos de grupos de WhatsApp',
      blocos: [
        paragrafo('O ISAC pode organizar na vitrine anúncios que foram divulgados publicamente nos grupos comunitários do bairro. Nesses casos:'),
        lista(
          'só o conteúdo do anúncio é usado; nomes e conversas que não fazem parte do anúncio são descartados;',
          'o anúncio passa pela mesma moderação;',
          'o autor pode pedir a remoção a qualquer momento, pelo contato do item 12.',
        ),
      ],
    },
    {
      id: 'selo-e-destaque',
      titulo: '8. Selo de verificado e planos de destaque',
      blocos: [
        lista(
          'O **selo de verificado** indica apenas que o ISAC conferiu a identidade de quem anuncia. Ele não garante o produto, o serviço ou a negociação, e pode ser retirado se as regras forem descumpridas.',
          'Os **planos de destaque** dão mais visibilidade a um anúncio. Eles não dispensam a moderação nem mudam a responsabilidade do anunciante. Parte do valor dos planos é usada para manter a plataforma e as ações do ISAC.',
          'As regras completas dos destaques (valores, pagamento e reembolso) estão no **Termo de Destaque**.',
        ),
      ],
    },
    {
      id: 'denuncias',
      titulo: '9. Denúncias',
      blocos: [
        paragrafo('Qualquer pessoa pode denunciar um anúncio pelo botão **"Denunciar anúncio"**. O anúncio denunciado volta para a moderação, que decide se ele continua no ar.'),
      ],
    },
    {
      id: 'seguranca',
      titulo: '10. Negocie com segurança',
      blocos: [
        atencao('Atenção · Recomendamos', {
          itens: [
            'não pagar nada adiantado sem ter certeza de quem está do outro lado;',
            'combinar encontros em locais públicos e movimentados, de preferência de dia;',
            'desconfiar de preços muito abaixo do normal e de pedidos de urgência;',
            'nunca enviar códigos recebidos por SMS ou WhatsApp, nem dados bancários e documentos;',
            'denunciar qualquer tentativa de golpe.',
          ],
        }),
      ],
    },
    {
      id: 'limitacao',
      titulo: '11. Limitação de responsabilidade',
      blocos: [
        paragrafo('Na medida permitida pela lei, o ISAC não responde por:'),
        lista(
          'negócios, pagamentos, entregas ou encontros combinados entre usuários;',
          'informações falsas ou incompletas publicadas por anunciantes;',
          'prejuízos causados por um usuário a outro;',
          'falhas temporárias da plataforma, perda de dados por motivos técnicos ou indisponibilidade do serviço.',
        ),
      ],
    },
    {
      id: 'contato',
      titulo: '12. Contato',
      blocos: [paragrafo(`Dúvidas, pedidos de remoção e denúncias: fale com a equipe ${CANAL_DE_CONTATO}.`)],
    },
    {
      id: 'mudancas',
      titulo: '13. Mudanças nestes Termos',
      blocos: [
        paragrafo('O ISAC pode atualizar estes Termos. Quando houver mudança importante, avisaremos na plataforma e pediremos um novo aceite. A data e a versão estão sempre no topo desta página.'),
      ],
    },
    {
      id: 'lei-e-foro',
      titulo: '14. Lei e foro',
      blocos: [
        paragrafo('Estes Termos seguem as leis brasileiras. Fica eleito o foro da Comarca de Cabo de Santo Agostinho/PE para resolver qualquer questão, salvo quando a lei garantir ao consumidor o foro do seu próprio domicílio.'),
      ],
    },
  ],
}

// -----------------------------------------------------------------------------
// POLÍTICA DE PRIVACIDADE
// -----------------------------------------------------------------------------
const POLITICA = {
  titulo: 'Política de privacidade',
  versao: LINHA_DA_VERSAO,
  abertura:
    'Esta política explica, em linguagem simples, quais dados o ISAC Conecta coleta, para que usa, com quem compartilha e quais são os seus direitos. Ela segue a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).',
  secoes: [
    {
      id: 'quem-cuida',
      titulo: '1. Quem cuida dos seus dados',
      blocos: [
        paragrafo('O controlador dos dados é o Instituto Social e Ambiental do Cabo (ISAC), CNPJ 52.857.013/0001-85, Cabo de Santo Agostinho/PE.'),
        paragrafo(`Contato para assuntos de privacidade: ${CANAL_DE_CONTATO}.`),
      ],
    },
    {
      id: 'dados-coletados',
      titulo: '2. Quais dados coletamos',
      blocos: [
        tabela(
          ['Dado', 'Quando', 'Para quê'],
          [
            ['Nome', 'No cadastro', 'Identificar quem publica'],
            ['Telefone', 'No cadastro e no anúncio', 'Login e contato dos interessados pelo WhatsApp'],
            ['Senha', 'No cadastro', 'Entrar na conta. Fica guardada criptografada; ninguém da equipe vê'],
            ['Texto, preço, bairro e categoria do anúncio', 'Ao publicar', 'Montar e mostrar o anúncio na vitrine'],
            ['Data e versão do aceite dos Termos', 'Ao aceitar', 'Comprovar que você concordou com as regras'],
            ['Registros de moderação e denúncias', 'Ao moderar ou denunciar', 'Manter a plataforma segura'],
            [
              'Dados de quem contrata destaque (nome do responsável, telefone, CNPJ se houver, plano, valor, datas e código do comprovante)',
              'Ao contratar um destaque',
              'Contratar o destaque, emitir o comprovante e cumprir obrigações legais e fiscais',
            ],
            ['Dados técnicos de acesso (data, hora e endereço IP)', 'Ao usar o site', 'Segurança e cumprimento da lei (Marco Civil da Internet)'],
          ],
        ),
        paragrafo('Quando um comércio paga um destaque por Pix, o ISAC recebe a confirmação do pagamento com os dados que o próprio Pix mostra a quem recebe (como o nome de quem pagou e o banco). Não pedimos nem guardamos senhas de banco ou dados de cartão.'),
        paragrafo('Fora isso, não pedimos CPF, endereço completo, documentos nem localização em tempo real. **Quem só consulta a vitrine não precisa informar nenhum dado.**'),
      ],
    },
    {
      id: 'o-que-fica-publico',
      titulo: '3. O que fica público',
      blocos: [
        lista(
          '**Fica visível para todos:** o conteúdo do anúncio, o bairro e o telefone informado no anúncio, porque ele é o meio de contato para os interessados. Coloque só um telefone que você aceita divulgar.',
          '**Não fica público:** o seu cadastro, os dados de pagamento, o histórico de moderação e as denúncias.',
        ),
      ],
    },
    {
      id: 'base-legal',
      titulo: '4. Por que podemos usar esses dados (base legal)',
      blocos: [
        lista(
          '**Para prestar o serviço que você pediu** (publicar e mostrar anúncios): execução dos Termos de uso (art. 7º, V, da LGPD).',
          '**Para contratar destaques e emitir comprovantes:** execução de contrato (art. 7º, V) e cumprimento de obrigação legal e fiscal (art. 7º, II).',
          '**Para segurança e prevenção de golpes** (moderação, denúncias, registros de acesso): legítimo interesse do ISAC e dos usuários (art. 7º, IX) e cumprimento de obrigação legal (art. 7º, II).',
          '**Anúncios vindos de grupos de WhatsApp:** legítimo interesse, considerando que o anúncio foi divulgado publicamente pelo próprio autor para a comunidade. Nomes e conversas que não fazem parte do anúncio são descartados, e o autor pode pedir a remoção a qualquer momento.',
        ),
      ],
    },
    {
      id: 'inteligencia-artificial',
      titulo: '5. Uso de inteligência artificial',
      blocos: [
        paragrafo('O texto do anúncio é enviado a um serviço de inteligência artificial para organizar as informações (categoria, preço, bairro e contato) e apontar possíveis golpes ou repetições.'),
        lista(
          'Só o texto do anúncio é enviado, nunca o seu cadastro.',
          'O resultado sempre passa por uma pessoa da equipe do ISAC antes de ser publicado.',
          'O provedor de IA pode estar fora do Brasil. Nesse caso, a transferência segue as regras da LGPD para transferência internacional de dados. Escolhemos provedores que não usam os dados enviados para treinar seus modelos, sempre que essa opção existir.',
        ),
      ],
    },
    {
      id: 'compartilhamento',
      titulo: '6. Com quem compartilhamos',
      blocos: [
        lista(
          '**Provedores que fazem a plataforma funcionar:** hospedagem, banco de dados (Supabase), o serviço de IA e a instituição de pagamento que processa o Pix dos destaques. Eles só usam os dados para prestar esse serviço ao ISAC.',
          '**Autoridades:** apenas quando a lei ou uma ordem judicial exigir.',
        ),
        atencao('Compromisso do ISAC', { texto: '**Nunca vendemos nem alugamos seus dados.**' }),
      ],
    },
    {
      id: 'tempo-de-guarda',
      titulo: '7. Por quanto tempo guardamos',
      blocos: [
        tabela(
          ['Dado', 'Por quanto tempo'],
          [
            ['Anúncio ativo', 'Até ser encerrado, ou 30 dias após a publicação'],
            ['Anúncio encerrado ou recusado', '6 meses, para segurança e consulta de denúncias, e depois é apagado'],
            ['Cadastro', 'Enquanto a conta existir'],
            ['Dados de pagamento e comprovantes de destaque', 'Pelo prazo exigido pela legislação fiscal'],
            ['Registros de acesso', '6 meses, como exige o Marco Civil da Internet'],
          ],
        ),
      ],
    },
    {
      id: 'seus-direitos',
      titulo: '8. Seus direitos',
      blocos: [
        paragrafo('Você pode, a qualquer momento e sem custo:'),
        lista(
          'saber quais dados temos sobre você;',
          'corrigir dados errados ou desatualizados;',
          'pedir para apagar seus anúncios ou a sua conta;',
          'pedir a remoção de um anúncio seu que veio de um grupo de WhatsApp;',
          'retirar o seu aceite, o que encerra a sua conta;',
          'reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
        ),
        paragrafo(`Para exercer qualquer direito, fale com a equipe ${CANAL_DE_CONTATO}. Respondemos em até 15 dias. Dados que a lei manda guardar (como os comprovantes de pagamento) só são apagados quando esse prazo terminar.`),
      ],
    },
    {
      id: 'seguranca',
      titulo: '9. Segurança',
      blocos: [
        lista(
          'As senhas e chaves do sistema ficam guardadas apenas no servidor, nunca no site.',
          'Cada pessoa da equipe só acessa o que precisa para a sua função.',
          'O telefone aparece mascarado nas telas internas de revisão.',
        ),
        paragrafo('Nenhum sistema é 100% seguro. Se houver um incidente que possa trazer risco a você, avisaremos e comunicaremos a ANPD, como manda a lei.'),
      ],
    },
    {
      id: 'criancas',
      titulo: '10. Crianças e adolescentes',
      blocos: [
        paragrafo('Para publicar anúncios é preciso ter 18 anos ou mais. Não coletamos dados de menores de idade de forma intencional. Se identificarmos um cadastro de menor, ele será apagado.'),
      ],
    },
    {
      id: 'mudancas',
      titulo: '11. Mudanças nesta política',
      blocos: [
        paragrafo('Se esta política mudar de forma importante, avisaremos na plataforma. A data e a versão estão sempre no topo desta página.'),
      ],
    },
  ],
}

// -----------------------------------------------------------------------------
// TERMO DE DESTAQUE (RF25). Valores e prazos iguais aos do banco (migration 012, D22).
// -----------------------------------------------------------------------------
const TERMO_DESTAQUE = {
  titulo: 'Termo de Destaque',
  versao: LINHA_DA_VERSAO,
  abertura:
    'Este termo vale para quem contrata um destaque na Área do comércio. Ele completa os Termos de uso e a Política de privacidade. Leia com atenção antes de pagar.',
  secoes: [
    {
      id: 'o-que-e',
      titulo: '1. O que é o destaque',
      blocos: [
        paragrafo('O destaque coloca um anúncio no carrossel **"Em destaque"**, no topo da vitrine, com o selo "Destaque". É para comércios com o selo Verificado.'),
      ],
    },
    {
      id: 'planos',
      titulo: '2. Planos e valores',
      blocos: [
        planos(
          { nome: 'Semanal', preco: 'R$ 15', periodo: 'por semana (7 dias)' },
          { nome: 'Mensal', preco: 'R$ 30', periodo: 'por mês (30 dias)' },
        ),
        lista(
          'Os dias começam a contar quando a equipe do ISAC aprova o destaque.',
          'Se você renovar antes de acabar, o novo período começa quando o atual terminar. Você não perde nenhum dia.',
        ),
      ],
    },
    {
      id: 'pagamento',
      titulo: '3. Pagamento e reembolso',
      blocos: [
        lista(
          'O pagamento é feito por **Pix**, à vista, na tela Contratar destaque. O plano, o período e o valor aparecem antes de você pagar.',
          'O botão de pagar só é liberado depois que você marca o aceite deste termo e da Política de privacidade.',
          'Quando o pagamento é confirmado, o comprovante fica disponível em **Meus destaques**.',
        ),
        atencao('Regra de reembolso', {
          texto: '**Reembolso integral** se o destaque for recusado antes de entrar no ar. Depois que o destaque estiver ativo, não há reembolso, salvo erro do ISAC.',
        }),
      ],
    },
    {
      id: 'analise',
      titulo: '4. Análise da equipe do ISAC',
      blocos: [
        lista(
          'Todo destaque passa pela análise da equipe antes de aparecer.',
          'O destaque pode ser recusado. Você vê o motivo em Meu negócio.',
          'O anúncio precisa estar aprovado e no ar durante todo o destaque.',
        ),
      ],
    },
    {
      id: 'retirada',
      titulo: '5. Quando o destaque é retirado',
      blocos: [
        paragrafo('A equipe pode retirar o destaque na hora, com o motivo, quando:'),
        lista(
          'houver denúncia consistente contra o anúncio;',
          'o anúncio desrespeitar os Termos de uso (por exemplo, item proibido ou golpe);',
          'o anúncio for editado e voltar para a análise, ou for encerrado.',
        ),
      ],
    },
    {
      id: 'nao-garante',
      titulo: '6. O que o ISAC não garante',
      blocos: [
        lista(
          'O ISAC não garante número de contatos, de visitas nem de vendas.',
          'A posição no carrossel pode mudar, porque ele mostra os destaques ativos em sequência.',
        ),
      ],
    },
    {
      id: 'responsabilidade',
      titulo: '7. A responsabilidade continua sua',
      blocos: [
        atencao('Atenção', {
          texto: 'O destaque não muda nada nos Termos de uso: você continua responsável pelo anúncio, pelas informações e pela negociação. O destaque também não dispensa a moderação.',
        }),
      ],
    },
    {
      id: 'para-onde-vai',
      titulo: '8. Para onde vai o valor',
      blocos: [paragrafo('O valor dos destaques ajuda a manter a plataforma e as ações do ISAC no bairro.')],
    },
    {
      id: 'seus-dados',
      titulo: '9. Seus dados',
      blocos: [
        paragrafo('Guardamos o plano, o valor, as datas, os dados da confirmação do Pix e o código do comprovante, para o controle do destaque e para cumprir obrigações legais e fiscais. A equipe vê esses dados só para decidir e acompanhar o destaque. No painel de impacto do ISAC aparecem só números somados, sem o nome de ninguém. Mais detalhes na Política de privacidade.'),
      ],
    },
  ],
}

// Os três documentos, pela chave usada nas rotas (/termos, /privacidade, /termo-destaque).
export const DOCUMENTOS_LEGAIS = {
  termos: TERMOS,
  privacidade: POLITICA,
  destaque: TERMO_DESTAQUE,
}

// As abas do topo da página, na ordem.
export const ABAS_LEGAIS = [
  { id: 'termos', rotulo: 'Termos de uso', para: '/termos' },
  { id: 'privacidade', rotulo: 'Política de privacidade', para: '/privacidade' },
  { id: 'destaque', rotulo: 'Termo de Destaque', para: '/termo-destaque' },
]
