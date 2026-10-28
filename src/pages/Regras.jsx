import { Link } from 'react-router-dom'
import CascaPagina from '../components/CascaPagina.jsx'
import './Regras.css'

const AVISO_TERMOS =
  'Rascunho do MVP, feito pela equipe do projeto. Antes de a plataforma funcionar de verdade, o ISAC deve pedir a revisão de um advogado.'

const AVISO_POLITICA =
  'Rascunho do MVP, feito pela equipe do projeto com base na Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018). Antes de a plataforma funcionar de verdade, o ISAC deve pedir a revisão de um advogado.'

// Texto do Figma, versão 1.0, de 15 de outubro de 2026.
// Cada seção é um título e uma lista de parágrafos ou de itens.
const TERMOS = [
  {
    titulo: '1. Quem somos',
    paragrafos: [
      'O ISAC Conecta é mantido pelo Instituto Social e Ambiental do Cabo (ISAC), associação civil sem fins econômicos, CNPJ 52.857.013/0001-85, com sede em Cabo de Santo Agostinho/PE.',
      'A plataforma organiza anúncios de produtos, serviços, empregos, imóveis, eventos e oportunidades comunitárias, para que moradores e comércios locais se encontrem com mais facilidade.',
    ],
  },
  {
    titulo: '2. O que a plataforma faz e o que não faz',
    itens: [
      'O ISAC Conecta só aproxima as pessoas. Toda negociação, pagamento e entrega acontece direto entre quem anuncia e quem se interessa, fora da plataforma.',
      'O ISAC não vende, não compra, não intermedeia pagamentos e não é parte de nenhum negócio feito por meio dos anúncios.',
      'O ISAC não garante a qualidade, a segurança, a legalidade ou a existência do que é anunciado, nem que as pessoas cumprirão o que combinaram.',
    ],
  },
  {
    titulo: '3. Quem pode usar',
    itens: [
      'Consultar a vitrine: qualquer pessoa, sem cadastro.',
      'Publicar anúncios: pessoas com 18 anos ou mais, que se cadastram com nome e telefone verdadeiros.',
      'Cada pessoa é responsável por manter seus dados corretos e por tudo que acontece na sua conta.',
    ],
  },
  {
    titulo: '4. Responsabilidade de quem anuncia',
    paragrafos: ['Ao publicar, você é o único responsável pelo seu anúncio e pela negociação. Isso inclui:'],
    itens: [
      'a veracidade das informações (descrição, preço, fotos, estado do produto, condições da vaga ou do serviço);',
      'ter o direito de vender, alugar, doar ou oferecer o que está anunciando;',
      'cumprir as leis que se aplicam ao que você oferece (por exemplo, leis trabalhistas para vagas de emprego e leis do consumidor para comércios);',
      'qualquer dano, prejuízo ou problema causado a outras pessoas pelo seu anúncio ou pela sua negociação.',
    ],
    fechamento: ['A aprovação de um anúncio pela moderação não transfere essa responsabilidade ao ISAC.'],
  },
  {
    titulo: '5. O que é proibido anunciar',
    paragrafos: ['É proibido publicar anúncios de:'],
    itens: [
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
    ],
    fechamento: [
      'Também é proibido publicar o mesmo anúncio várias vezes, usar dados de outra pessoa e enviar mensagens feitas para enganar o sistema de organização automática.',
    ],
  },
  {
    titulo: '6. Moderação',
    itens: [
      'Todo anúncio novo passa pela moderação do ISAC antes de aparecer na vitrine.',
      'Um sistema automático (inteligência artificial) organiza o texto e pode marcar anúncios como suspeitos ou repetidos. Quem decide é sempre uma pessoa da equipe do ISAC.',
      'O ISAC pode, a qualquer momento e sem aviso prévio, aprovar, recusar ou pedir ajustes em um anúncio, informando o motivo; remover anúncios já publicados que descumpram estes Termos; e suspender ou bloquear contas que descumpram estes Termos.',
      'A moderação é uma verificação simples e não é garantia de que o anúncio é verdadeiro ou seguro.',
    ],
  },
  {
    titulo: '7. Anúncios vindos de grupos de WhatsApp',
    paragrafos: [
      'O ISAC pode organizar na vitrine anúncios que foram divulgados publicamente nos grupos comunitários do bairro. Nesses casos:',
    ],
    itens: [
      'só o conteúdo do anúncio é usado; nomes e conversas que não fazem parte do anúncio são descartados;',
      'o anúncio passa pela mesma moderação;',
      'o autor pode pedir a remoção a qualquer momento, pelo contato do item 12.',
    ],
  },
  {
    titulo: '8. Selo de verificado e planos de destaque',
    itens: [
      'O selo de verificado indica apenas que o ISAC conferiu a identidade de quem anuncia. Ele não garante o produto, o serviço ou a negociação, e pode ser retirado se as regras forem descumpridas.',
      'Planos de destaque dão mais visibilidade a um anúncio. Eles não dispensam a moderação nem mudam a responsabilidade do anunciante. Parte do valor dos planos é usada para manter a plataforma e as ações do ISAC.',
    ],
  },
  {
    titulo: '9. Denúncias',
    paragrafos: [
      'Qualquer pessoa pode denunciar um anúncio pelo botão "Denunciar anúncio". O anúncio denunciado volta para a moderação, que decide se ele continua no ar.',
    ],
  },
  {
    titulo: '10. Negocie com segurança',
    paragrafos: ['Recomendamos:'],
    itens: [
      'não pagar nada adiantado sem ter certeza de quem está do outro lado;',
      'combinar encontros em locais públicos e movimentados, de preferência de dia;',
      'desconfiar de preços muito abaixo do normal e de pedidos de urgência;',
      'nunca enviar códigos recebidos por SMS ou WhatsApp, nem dados bancários e documentos;',
      'denunciar qualquer tentativa de golpe.',
    ],
  },
  {
    titulo: '11. Limitação de responsabilidade',
    paragrafos: ['Na medida permitida pela lei, o ISAC não responde por:'],
    itens: [
      'negócios, pagamentos, entregas ou encontros combinados entre usuários;',
      'informações falsas ou incompletas publicadas por anunciantes;',
      'prejuízos causados por um usuário a outro;',
      'falhas temporárias da plataforma, perda de dados por motivos técnicos ou indisponibilidade do serviço.',
    ],
  },
  {
    titulo: '12. Contato',
    paragrafos: ['Dúvidas, pedidos de remoção e denúncias: [e-mail do ISAC] ou [WhatsApp do ISAC].'],
  },
  {
    titulo: '13. Mudanças nestes Termos',
    paragrafos: [
      'O ISAC pode atualizar estes Termos. Quando houver mudança importante, avisaremos na plataforma e pediremos um novo aceite. A data e a versão estão sempre no topo desta página.',
    ],
  },
  {
    titulo: '14. Lei e foro',
    paragrafos: [
      'Estes Termos seguem as leis brasileiras. Fica eleito o foro da Comarca de Cabo de Santo Agostinho/PE para resolver qualquer questão, salvo quando a lei garantir ao consumidor o foro do seu próprio domicílio.',
    ],
  },
]

const POLITICA = [
  {
    titulo: '1. Quem cuida dos seus dados',
    paragrafos: [
      'O controlador dos dados é o Instituto Social e Ambiental do Cabo (ISAC), CNPJ 52.857.013/0001-85, Cabo de Santo Agostinho/PE.',
      'Contato para assuntos de privacidade: [e-mail do ISAC].',
    ],
  },
  {
    titulo: '2. Quais dados coletamos',
    linhas: [
      'Nome · No cadastro · Identificar quem publica',
      'Telefone · No cadastro e no anúncio · Login e contato dos interessados pelo WhatsApp',
      'Senha · No cadastro · Entrar na conta. Fica guardada criptografada; ninguém da equipe vê',
      'Texto, preço, bairro e categoria do anúncio · Ao publicar · Montar e mostrar o anúncio na vitrine',
      'Data e versão do aceite dos Termos · Ao aceitar · Comprovar que você concordou com as regras',
      'Registros de moderação e denúncias · Ao moderar ou denunciar · Manter a plataforma segura',
      'Dados técnicos de acesso (data, hora e endereço IP) · Ao usar o site · Segurança e cumprimento da lei (Marco Civil da Internet)',
    ],
    fechamento: [
      'Não coletamos CPF, endereço completo, documentos, dados bancários nem localização em tempo real.',
      'Quem só consulta a vitrine não precisa informar nenhum dado.',
    ],
  },
  {
    titulo: '3. O que fica público',
    itens: [
      'Fica visível para todos: o conteúdo do anúncio, o bairro e o telefone informado no anúncio, porque ele é o meio de contato para os interessados. Coloque só um telefone que você aceita divulgar.',
      'Não fica público: o seu cadastro, o histórico de moderação e as denúncias.',
    ],
  },
  {
    titulo: '4. Por que podemos usar esses dados (base legal)',
    itens: [
      'Para prestar o serviço que você pediu (publicar e mostrar anúncios): execução dos Termos de Uso (art. 7º, V, da LGPD).',
      'Para segurança e prevenção de golpes (moderação, denúncias, registros de acesso): legítimo interesse do ISAC e dos usuários (art. 7º, IX) e cumprimento de obrigação legal (art. 7º, II).',
      'Anúncios vindos de grupos de WhatsApp: legítimo interesse, considerando que o anúncio foi divulgado publicamente pelo próprio autor para a comunidade. Nomes e conversas que não fazem parte do anúncio são descartados, e o autor pode pedir a remoção a qualquer momento.',
    ],
  },
  {
    titulo: '5. Uso de inteligência artificial',
    paragrafos: [
      'O texto do anúncio é enviado a um serviço de inteligência artificial para organizar as informações (categoria, preço, bairro e contato) e apontar possíveis golpes ou repetições.',
    ],
    itens: [
      'Só o texto do anúncio é enviado, nunca o seu cadastro.',
      'O resultado sempre passa por uma pessoa da equipe do ISAC antes de ser publicado.',
      'O provedor de IA pode estar fora do Brasil. Escolhemos provedores que não usam os dados enviados para treinar seus modelos, sempre que essa opção existir. [Nome do provedor escolhido pela equipe]',
    ],
  },
  {
    titulo: '6. Com quem compartilhamos',
    itens: [
      'Provedores que fazem a plataforma funcionar: hospedagem, banco de dados (Supabase) e o serviço de IA. Eles só usam os dados para prestar esse serviço ao ISAC.',
      'Autoridades: apenas quando a lei ou uma ordem judicial exigir.',
    ],
    fechamento: ['Nunca vendemos nem alugamos seus dados.'],
  },
  {
    titulo: '7. Por quanto tempo guardamos',
    linhas: [
      'Anúncio ativo · Até ser encerrado, ou 30 dias após a publicação',
      'Anúncio encerrado ou recusado · 6 meses, para segurança e consulta de denúncias, e depois é apagado',
      'Cadastro · Enquanto a conta existir',
      'Registros de acesso · 6 meses, como exige o Marco Civil da Internet',
    ],
  },
  {
    titulo: '8. Seus direitos',
    paragrafos: ['Você pode, a qualquer momento e sem custo:'],
    itens: [
      'saber quais dados temos sobre você;',
      'corrigir dados errados ou desatualizados;',
      'pedir para apagar seus anúncios ou a sua conta;',
      'pedir a remoção de um anúncio seu que veio de um grupo de WhatsApp;',
      'retirar o seu aceite, o que encerra a sua conta;',
      'reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
    ],
    fechamento: ['Para exercer qualquer direito, fale com [e-mail do ISAC]. Respondemos em até 15 dias.'],
  },
  {
    titulo: '9. Segurança',
    itens: [
      'As senhas e chaves do sistema ficam guardadas apenas no servidor, nunca no site.',
      'Cada pessoa da equipe só acessa o que precisa para a sua função.',
      'O telefone aparece mascarado nas telas internas de revisão.',
    ],
    fechamento: [
      'Nenhum sistema é 100% seguro. Se houver um incidente que possa trazer risco a você, avisaremos e comunicaremos a ANPD, como manda a lei.',
    ],
  },
  {
    titulo: '10. Crianças e adolescentes',
    paragrafos: [
      'Para publicar anúncios é preciso ter 18 anos ou mais. Não coletamos dados de menores de idade de forma intencional. Se identificarmos um cadastro de menor, ele será apagado.',
    ],
  },
  {
    titulo: '11. Mudanças nesta política',
    paragrafos: [
      'Se esta política mudar de forma importante, avisaremos na plataforma. A data e a versão estão sempre no topo desta página.',
    ],
  },
]

const AVISO_DESTAQUE =
  'Rascunho do MVP, feito pela equipe do projeto. Nesta versão o pagamento é simulado (ambiente de teste) e nada é cobrado. Antes de cobrar de verdade, o ISAC deve pedir a revisão de um advogado e atualizar este termo.'

// Termo de Destaque (RF25): o que o comércio aceita ao contratar um destaque.
// Os valores e prazos são os mesmos do banco (migration 012, decisão D22).
const TERMO_DESTAQUE = [
  {
    titulo: '1. O que é o destaque',
    paragrafos: [
      'O destaque coloca um anúncio no carrossel "Em destaque", no topo da vitrine, com o selo "Destaque". É para comércios com o selo Verificado.',
    ],
  },
  {
    titulo: '2. Planos e valores',
    itens: [
      'Semanal: R$ 15,00 por 7 dias.',
      'Mensal: R$ 30,00 por 30 dias.',
      'Os dias começam a contar quando a equipe do ISAC aprova o destaque.',
      'Se você renovar antes de acabar, o novo período começa quando o atual terminar. Você não perde nenhum dia.',
    ],
  },
  {
    titulo: '3. Pagamento',
    itens: [
      'Nesta versão o pagamento é simulado (ambiente de teste): nenhum valor é cobrado, e o código Pix mostrado não paga nada.',
      'O comprovante desta versão é de teste e não tem valor fiscal.',
      'Quando a cobrança for de verdade, este termo será atualizado e pediremos o seu aceite de novo.',
    ],
  },
  {
    titulo: '4. Análise da equipe do ISAC',
    itens: [
      'Todo destaque passa pela análise da equipe antes de aparecer.',
      'O destaque pode ser recusado. Você vê o motivo em Meu negócio.',
      'O anúncio precisa estar aprovado e no ar durante todo o destaque.',
    ],
  },
  {
    titulo: '5. Quando o destaque é retirado',
    paragrafos: ['A equipe pode retirar o destaque na hora, com o motivo, quando:'],
    itens: [
      'houver denúncia consistente contra o anúncio;',
      'o anúncio desrespeitar os Termos de uso (por exemplo, item proibido ou golpe);',
      'o anúncio for editado e voltar para a análise, ou for encerrado.',
    ],
  },
  {
    titulo: '6. O que o ISAC não garante',
    itens: [
      'O ISAC não garante número de contatos, de visitas nem de vendas.',
      'A posição no carrossel pode mudar, porque ele mostra os destaques ativos em sequência.',
    ],
  },
  {
    titulo: '7. A responsabilidade continua sua',
    paragrafos: [
      'O destaque não muda nada nos Termos de uso: você continua responsável pelo anúncio, pelas informações e pela negociação. O destaque também não dispensa a moderação.',
    ],
  },
  {
    titulo: '8. Para onde vai o valor',
    paragrafos: [
      'O valor dos destaques ajuda a manter a plataforma e as ações do ISAC no bairro.',
    ],
  },
  {
    titulo: '9. Seus dados',
    paragrafos: [
      'Guardamos o plano, o valor, as datas e o código do comprovante, para o controle do destaque. A equipe vê esses dados só para decidir o destaque. No painel de impacto do ISAC aparecem só números somados, sem o nome de ninguém. Mais detalhes na Política de privacidade.',
    ],
  },
]

// Desenha parágrafos, lista e linhas de uma seção.
// Recebe a seção.
// Devolve os blocos de texto, sem HTML vindo de fora.
function Secao({ secao }) {
  return (
    <section className="regras__secao">
      <h2>{secao.titulo}</h2>
      {secao.paragrafos?.map((texto) => (
        <p key={texto}>{texto}</p>
      ))}
      {secao.itens ? (
        <ul>
          {secao.itens.map((texto) => (
            <li key={texto}>{texto}</li>
          ))}
        </ul>
      ) : null}
      {secao.linhas?.map((texto) => (
        <p key={texto}>{texto}</p>
      ))}
      {secao.fechamento?.map((texto) => (
        <p key={texto}>{texto}</p>
      ))}
    </section>
  )
}

// O conteúdo de cada aba: as seções, o aviso de rascunho e o texto de abertura.
const ABAS = {
  termos: {
    secoes: TERMOS,
    aviso: AVISO_TERMOS,
    versao: 'Versão 1.0 · Atualizado em 15 de outubro de 2026',
    abertura: 'Bem-vindo ao ISAC Conecta, a vitrine on-line da economia do bairro. Ao criar uma conta ou publicar um anúncio, você declara que leu e aceita estes Termos e a nossa Política de Privacidade. Se não concordar, não use a plataforma.',
  },
  privacidade: {
    secoes: POLITICA,
    aviso: AVISO_POLITICA,
    versao: 'Versão 1.0 · Atualizado em 15 de outubro de 2026',
    abertura: 'Esta política explica, em linguagem simples, quais dados o ISAC Conecta coleta, para que usa, com quem compartilha e quais são os seus direitos.',
  },
  destaque: {
    secoes: TERMO_DESTAQUE,
    aviso: AVISO_DESTAQUE,
    versao: 'Versão 1.0 · Atualizado em 28 de outubro de 2026',
    abertura: 'Este termo vale para quem contrata um destaque na Área do comércio. Ele completa os Termos de uso e a Política de privacidade.',
  },
}

// As abas do topo, na ordem.
const LISTA_DE_ABAS = [
  { id: 'termos', rotulo: 'Termos de uso', para: '/termos' },
  { id: 'privacidade', rotulo: 'Política de privacidade', para: '/privacidade' },
  { id: 'destaque', rotulo: 'Termo de Destaque', para: '/termo-destaque' },
]

// Termos de uso, Política de privacidade e Termo de Destaque, no mesmo formato do Figma.
// Recebe a aba: "termos", "privacidade" ou "destaque".
// Devolve a página com as três abas.
export default function Regras({ aba }) {
  const atual = ABAS[aba] ? aba : 'termos'
  const { secoes, aviso, abertura, versao } = ABAS[atual]

  return (
    <CascaPagina>
      <main className="regras">
        <p className="regras__olho">Termos e privacidade</p>
        <h1>Regras do ISAC Conecta</h1>
        <p className="regras__versao">{versao}</p>
        <div className="regras__abas" role="tablist" aria-label="Textos legais">
          {LISTA_DE_ABAS.map((item) => (
            <Link
              key={item.id}
              to={item.para}
              role="tab"
              aria-selected={atual === item.id}
              className={atual === item.id ? 'regras__aba regras__aba--ativa' : 'regras__aba'}
            >
              {item.rotulo}
            </Link>
          ))}
        </div>
        <p className="regras__nota">{aviso}</p>
        <p>{abertura}</p>
        {secoes.map((secao) => (
          <Secao key={secao.titulo} secao={secao} />
        ))}
      </main>
    </CascaPagina>
  )
}
