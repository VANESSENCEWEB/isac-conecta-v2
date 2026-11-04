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

// Links do topo da página inicial (âncoras para as partes da própria página).
export const LINKS_DO_INICIO = [
  { id: 'como-funciona', rotulo: 'Como funciona', para: '/#como-funciona' },
  { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine' },
  { id: 'para-o-comercio', rotulo: 'Para o comércio', para: '/#para-o-comercio' },
]

// Itens que viram links no cabeçalho, no desktop.
// Recebe o papel.
// Devolve a lista sem Buscar (a busca já é o campo) e sem o botão do meio.
// O visitante vê só "Vitrine": Entrar e Anunciar já são botões do cabeçalho.
export function itensDoCabecalho(papel) {
  if (!ITENS_POR_PERFIL[papel] || papel === 'visitante') {
    return CABECALHO_DO_VISITANTE
  }

  return itensDaBarra(papel).filter((item) => item.id !== 'buscar' && !item.publicar)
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
