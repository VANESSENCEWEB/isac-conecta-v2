import {
  IconeBandeira,
  IconeBusca,
  IconeCasa,
  IconeEntrar,
  IconeFila,
  IconeLista,
  IconeLoja,
  IconePessoa,
} from './Icones.jsx'

// Uma lista só para a barra do celular e para os links do desktop.
// O comércio troca "Anúncios" por "Negócio", como no Figma.
// "publicar" é o botão + da barra. No desktop ele vira o botão Anunciar.
// "rotuloCabecalho" só muda o texto longo, que não cabe na pílula do celular.
const ITENS_POR_PERFIL = {
  visitante: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine', Icone: IconeCasa },
    { id: 'buscar', rotulo: 'Buscar', para: '/buscar', Icone: IconeBusca },
    { id: 'publicar', publicar: true, para: '/publicar' },
    { id: 'entrar', rotulo: 'Entrar', para: '/entrar', Icone: IconeEntrar },
  ],
  morador: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine', Icone: IconeCasa },
    { id: 'buscar', rotulo: 'Buscar', para: '/buscar', Icone: IconeBusca },
    { id: 'publicar', publicar: true, para: '/publicar' },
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
    { id: 'publicar', publicar: true, para: '/publicar' },
    { id: 'negocio', rotulo: 'Negócio', para: '/negocio', Icone: IconeLoja },
    { id: 'perfil', rotulo: 'Perfil', para: '/perfil', Icone: IconePessoa },
  ],
  // A equipe usa a mesma barra dos outros perfis (Vitrine, +, Perfil), com Fila e Denúncias.
  // O + da equipe abre "Importar o grupo" (a equipe não publica anúncio próprio).
  // Selos, Convites, Painel, Usuários e Categorias ficam nos atalhos do Perfil.
  moderador: [
    { id: 'vitrine', rotulo: 'Vitrine', para: '/vitrine', Icone: IconeCasa },
    { id: 'fila', rotulo: 'Fila', para: '/equipe/fila', Icone: IconeFila },
    { id: 'importar', publicar: true, para: '/equipe/convites/importar', rotuloAcessivel: 'Importar o grupo do WhatsApp' },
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

// Itens que viram links no cabeçalho, no desktop.
// Recebe o papel.
// Devolve a mesma lista, sem Buscar (a busca já é o campo) e sem o botão +.
export function itensDoCabecalho(papel) {
  return itensDaBarra(papel).filter((item) => item.id !== 'buscar' && !item.publicar)
}

// Descobre qual item combina com o endereço, na barra e no cabeçalho.
// Recebe o caminho, por exemplo "/meus-anuncios/12", e o papel.
// Devolve o id do item, ou null quando nenhum fica marcado.
// Para o visitante, "/" é a página inicial (nenhum item marcado); para quem entrou, é a vitrine.
export function itemAtivoDaRota(caminho, papel = 'visitante') {
  if (caminho === '/buscar') return 'buscar'
  if (caminho === '/entrar') return 'entrar'
  if (caminho === '/') return papel === 'visitante' ? null : 'vitrine'
  if (caminho === '/vitrine' || caminho.startsWith('/anuncio/')) return 'vitrine'
  if (caminho.startsWith('/meus-anuncios')) return 'anuncios'
  if (caminho.startsWith('/negocio')) return 'negocio'
  if (caminho === '/perfil') return 'perfil'
  if (caminho === '/equipe/fila' || caminho.startsWith('/equipe/anuncio/')) return 'fila'
  if (caminho.startsWith('/equipe/denuncias')) return 'denuncias'
  if (caminho.startsWith('/equipe/selos')) return 'selos'
  if (caminho.startsWith('/equipe/painel')) return 'painel'

  return null
}
