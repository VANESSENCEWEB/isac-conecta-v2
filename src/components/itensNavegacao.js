import {
  IconeBandeira,
  IconeBusca,
  IconeCasa,
  IconeConta,
  IconeCoracao,
  IconeFila,
  IconeLista,
  IconeLoja,
  IconePessoa,
} from './Icones.jsx'

// Endereço dos salvos. Visitante que abre este endereço (pela aba Salvos ou tocando no coração)
// vê o convite "Entre para ver seus salvos"; quem já entrou vê a aba Salvos do perfil.
export const LINK_DOS_SALVOS = '/perfil?aba=salvos'

// Uma lista só para a barra do celular e para os links do desktop.
// Todos os perfis têm 5 itens, com o botão do meio (terracota) sempre no centro.
// O comércio troca "Anúncios" por "Negócio", como no Figma.
// "publicar" é o botão do meio da barra. No desktop ele vira o botão Anunciar.
// "rotuloCabecalho" só muda o texto longo, que não cabe na barra do celular.
// "precisaEntrar" leva o visitante para Entrar e, depois, de volta para "para".
const ITENS_POR_PERFIL = {
  visitante: [
    { id: 'inicio', rotulo: 'Início', para: '/', Icone: IconeCasa },
    { id: 'buscar', rotulo: 'Buscar', para: '/buscar', Icone: IconeBusca },
    { id: 'publicar', publicar: true, rotulo: 'Anunciar', para: '/publicar' },
    // Salvos: sem conta, abre o convite "Entre para ver seus salvos" (RotaProtegida), e não o Entrar direto.
    { id: 'salvos', rotulo: 'Salvos', para: LINK_DOS_SALVOS, Icone: IconeCoracao },
    { id: 'entrar', rotulo: 'Entrar', para: '/entrar', Icone: IconeConta },
  ],
  morador: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine', Icone: IconeCasa },
    { id: 'buscar', rotulo: 'Buscar', para: '/buscar', Icone: IconeBusca },
    { id: 'publicar', publicar: true, rotulo: 'Anunciar', para: '/publicar' },
    {
      id: 'anuncios',
      rotulo: 'Anúncios',
      rotuloCabecalho: 'Meus anúncios',
      para: '/meus-anuncios',
      Icone: IconeLista,
    },
    { id: 'perfil', rotulo: 'Perfil', para: '/perfil', Icone: IconePessoa },
  ],
  comercio: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine', Icone: IconeCasa },
    { id: 'buscar', rotulo: 'Buscar', para: '/buscar', Icone: IconeBusca },
    { id: 'publicar', publicar: true, rotulo: 'Anunciar', para: '/publicar' },
    { id: 'negocio', rotulo: 'Negócio', para: '/negocio', Icone: IconeLoja },
    { id: 'perfil', rotulo: 'Perfil', para: '/perfil', Icone: IconePessoa },
  ],
  // A equipe usa a mesma barra dos outros perfis (Vitrine, +, Perfil), com Fila e Denúncias.
  // O + da equipe abre "Importar o grupo" (a equipe não publica anúncio próprio).
  // Selos, Convites, Painel, Usuários e Categorias ficam nos atalhos do Perfil.
  moderador: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine', Icone: IconeCasa },
    { id: 'fila', rotulo: 'Fila', para: '/equipe/fila', Icone: IconeFila },
    { id: 'importar', publicar: true, rotulo: 'Importar', para: '/equipe/convites/importar', rotuloAcessivel: 'Importar o grupo do WhatsApp' },
    { id: 'denuncias', rotulo: 'Denúncias', para: '/equipe/denuncias', Icone: IconeBandeira },
    { id: 'perfil', rotulo: 'Perfil', para: '/perfil', Icone: IconePessoa },
  ],
}

// Itens da barra de baixo, no celular.
// Recebe o papel: visitante, morador, comercio ou moderador.
// Devolve a lista daquele perfil, ou a do visitante se o papel não existir.
export function itensDaBarra(papel) {
  return ITENS_POR_PERFIL[papel] || ITENS_POR_PERFIL.visitante
}

// Links do cabeçalho do visitante, no desktop (Entrar vira um botão à parte).
const CABECALHO_DO_VISITANTE = [{ id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine', Icone: IconeCasa }]

// Links do cabeçalho no COMPUTADOR, para quem entrou (no computador não existe a barra de baixo).
// Ficam só as páginas do dia a dia; o resto vai para o menu da conta (MenuDaConta), o ☰ e o rodapé.
// "Perfil" não entra aqui: ele é o botão da conta, com o nome da pessoa.
const CABECALHO_POR_PERFIL = {
  morador: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine' },
    { id: 'anuncios', rotulo: 'Meus anúncios', para: '/meus-anuncios' },
    { id: 'salvos', rotulo: 'Salvos', para: LINK_DOS_SALVOS },
  ],
  comercio: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine' },
    { id: 'negocio', rotulo: 'Meu negócio', para: '/negocio' },
    { id: 'anuncios', rotulo: 'Meus anúncios', para: '/meus-anuncios' },
  ],
  // A equipe não tem links no topo: tudo fica no menu que abre no nome dela (sem item repetido).
  moderador: [
  ],
}

// Atalhos de cada perfil, em grupos. É a lista do menu da conta (cabeçalho, no computador),
// do grupo "Sua área" no menu ☰ e da coluna da conta no rodapé. Uma lista só = os três iguais.
// Cada grupo: { titulo, itens: [{ id, rotulo, para }] }.
const ATALHOS_POR_PERFIL = {
  morador: [
    {
      titulo: 'Minha conta',
      itens: [
        { id: 'perfil', rotulo: 'Minha área', para: '/perfil' },
        { id: 'anuncios', rotulo: 'Meus anúncios', para: '/meus-anuncios' },
        { id: 'salvos', rotulo: 'Salvos', para: LINK_DOS_SALVOS },
        { id: 'historico', rotulo: 'Vistos e contatos', para: '/perfil?aba=historico' },
        { id: 'dados', rotulo: 'Meus dados', para: '/perfil?aba=dados' },
      ],
    },
    {
      titulo: 'Tem um negócio?',
      itens: [{ id: 'selo', rotulo: 'Pedir o selo de comércio', para: '/negocio/selo' }],
    },
  ],
  comercio: [
    {
      titulo: 'Meu negócio',
      itens: [
        { id: 'negocio', rotulo: 'Área do comércio', para: '/negocio' },
        { id: 'destaque', rotulo: 'Contratar destaque', para: '/negocio/destaque' },
        { id: 'selo', rotulo: 'Selo de verificado', para: '/negocio/selo' },
      ],
    },
    {
      titulo: 'Minha conta',
      itens: [
        { id: 'perfil', rotulo: 'Minha área', para: '/perfil' },
        { id: 'anuncios', rotulo: 'Meus anúncios', para: '/meus-anuncios' },
        { id: 'salvos', rotulo: 'Salvos', para: LINK_DOS_SALVOS },
        { id: 'dados', rotulo: 'Meus dados', para: '/perfil?aba=dados' },
      ],
    },
  ],
  moderador: [
    {
      titulo: 'Moderação',
      itens: [
        { id: 'fila', rotulo: 'Fila de moderação', para: '/equipe/fila' },
        { id: 'denuncias', rotulo: 'Denúncias', para: '/equipe/denuncias' },
        { id: 'selos', rotulo: 'Selos e destaques', para: '/equipe/selos' },
        { id: 'telefones', rotulo: 'Confirmar WhatsApp', para: '/equipe/telefones' },
      ],
    },
    {
      titulo: 'Grupo do bairro',
      itens: [
        { id: 'importar', rotulo: 'Importar o grupo', para: '/equipe/convites/importar' },
        { id: 'convites', rotulo: 'Convites do grupo', para: '/equipe/convites' },
      ],
    },
    {
      titulo: 'Gestão',
      itens: [
        { id: 'painel', rotulo: 'Painel de impacto', para: '/equipe/painel' },
        { id: 'usuarios', rotulo: 'Usuários', para: '/equipe/usuarios' },
        { id: 'categorias', rotulo: 'Categorias', para: '/equipe/categorias' },
        { id: 'perfil', rotulo: 'Meu perfil', para: '/perfil' },
      ],
    },
  ],
}

// Atalhos do perfil, em grupos.
// Recebe o papel.
// Devolve os grupos, ou uma lista vazia para o visitante (ele ainda não tem conta).
export function atalhosDaConta(papel) {
  return ATALHOS_POR_PERFIL[papel] || []
}

// Atalhos do submenu da conta, no cabeçalho do computador: os mesmos de atalhosDaConta,
// sem os itens que já são links no próprio cabeçalho (nada aparece duas vezes no topo).
// Recebe o papel.
// Devolve os grupos que sobraram (grupo vazio some).
export function atalhosDoSubmenu(papel) {
  const noTopo = new Set(itensDoCabecalho(papel).map((item) => item.para))
  // A equipe não tem "Vitrine" no topo, então o submenu abre com ela.
  const vitrine = papel === 'moderador' ? [{ titulo: 'Ver o app', itens: [{ id: 'vitrine', rotulo: 'Vitrine do bairro', para: '/vitrine' }] }] : []

  return [...vitrine, ...atalhosDaConta(papel)]
    .map((grupo) => ({ ...grupo, itens: grupo.itens.filter((item) => !noTopo.has(item.para)) }))
    .filter((grupo) => grupo.itens.length > 0)
}

// Nome curto do perfil, para mostrar no menu da conta e no rodapé.
// Recebe o papel. Devolve o texto.
export function nomeDoPerfil(papel) {
  const NOMES = { morador: 'Morador', comercio: 'Comércio', moderador: 'Equipe ISAC' }
  return NOMES[papel] || 'Visitante'
}

// Links do topo da página inicial (âncoras para as partes da própria página).
export const LINKS_DO_INICIO = [
  { id: 'como-funciona', rotulo: 'Como funciona', para: '/#como-funciona' },
  { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine' },
  { id: 'para-o-comercio', rotulo: 'Para o comércio', para: '/#para-o-comercio' },
]

// Itens que viram links no cabeçalho, no desktop.
// Recebe o papel.
// Devolve os links daquele perfil (sem Buscar, que já é o campo, e sem Perfil, que é o botão da conta).
// O visitante vê só "Vitrine": Entrar e Anunciar já são botões do cabeçalho.
export function itensDoCabecalho(papel) {
  return CABECALHO_POR_PERFIL[papel] || CABECALHO_DO_VISITANTE
}

// O botão de ação do cabeçalho no computador (o mesmo botão do meio da barra do celular).
// Recebe o papel.
// Devolve { rotulo, para }: "Anunciar" para todos; "Importar grupo" para a equipe,
// que não publica anúncio próprio.
export function acaoDoCabecalho(papel) {
  if (papel === 'moderador') {
    return { rotulo: 'Importar grupo', para: '/equipe/convites/importar' }
  }

  return { rotulo: 'Anunciar', para: '/publicar' }
}

// Descobre qual item combina com o endereço, na barra e no cabeçalho.
// Recebe o caminho, por exemplo "/meus-anuncios/12", e o papel.
// Devolve o id do item, ou null quando nenhum fica marcado.
// Para o visitante, "/" é a página inicial (Início); para quem entrou, é a vitrine.
export function itemAtivoDaRota(caminho, papel = 'visitante') {
  if (caminho === '/buscar') return 'buscar'
  if (caminho === '/entrar') return 'entrar'
  if (caminho === '/') return papel === 'visitante' ? 'inicio' : 'vitrine'
  if (caminho === '/vitrine' || caminho.startsWith('/anuncio/')) return 'vitrine'
  if (caminho.startsWith('/meus-anuncios')) return 'anuncios'
  if (caminho.startsWith('/negocio')) return 'negocio'
  if (caminho === '/perfil') return papel === 'visitante' ? 'salvos' : 'perfil'
  if (caminho === '/equipe/fila' || caminho.startsWith('/equipe/anuncio/')) return 'fila'
  if (caminho.startsWith('/equipe/denuncias')) return 'denuncias'
  if (caminho.startsWith('/equipe/selos')) return 'selos'
  if (caminho.startsWith('/equipe/painel')) return 'painel'

  return null
}
