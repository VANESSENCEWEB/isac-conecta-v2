import {
  IconeBandeira,
  IconeBusca,
  IconeCadeado,
  IconeCasa,
  IconeCoracao,
  IconeEscudo,
  IconeFila,
  IconeLista,
  IconeCamadas,
  IconeLoja,
  IconePessoa,
} from '../../components/Icones.jsx'

// O menu do Perfil muda com o papel. "aba" troca a parte da direita; "para" abre outra tela.
export const MENU_POR_PAPEL = {
  morador: [
    { id: 'resumo', rotulo: 'Resumo', Icone: IconeCasa, aba: 'resumo' },
    { id: 'anuncios', rotulo: 'Meus anúncios', Icone: IconeLista, para: '/meus-anuncios' },
    { id: 'salvos', rotulo: 'Salvos', Icone: IconeCoracao, aba: 'salvos' },
    { id: 'historico', rotulo: 'Vistos e contatos', Icone: IconeBusca, aba: 'historico' },
    { id: 'dados', rotulo: 'Meus dados', Icone: IconePessoa, aba: 'dados' },
    { id: 'senha', rotulo: 'Trocar senha', Icone: IconeCadeado, aba: 'senha' },
    { id: 'ajuda', rotulo: 'Ajuda e segurança', Icone: IconeEscudo, aba: 'ajuda' },
    { id: 'selo', rotulo: 'Tenho um comércio', Icone: IconeLoja, para: '/negocio/selo' },
  ],
  moderador: [
    { id: 'resumo', rotulo: 'Resumo', Icone: IconeCasa, aba: 'resumo' },
    { id: 'fila', rotulo: 'Fila de moderação', Icone: IconeFila, para: '/equipe/fila' },
    { id: 'denuncias', rotulo: 'Denúncias', Icone: IconeBandeira, para: '/equipe/denuncias' },
    { id: 'selos', rotulo: 'Selos e destaques', Icone: IconeLoja, para: '/equipe/selos' },
    { id: 'convites', rotulo: 'Convites do grupo', Icone: IconeLista, para: '/equipe/convites' },
    { id: 'usuarios', rotulo: 'Usuários', Icone: IconePessoa, para: '/equipe/usuarios' },
    { id: 'categorias', rotulo: 'Categorias', Icone: IconeCamadas, para: '/equipe/categorias' },
    { id: 'dados', rotulo: 'Meus dados', Icone: IconePessoa, aba: 'dados' },
    { id: 'senha', rotulo: 'Trocar senha', Icone: IconeCadeado, aba: 'senha' },
  ],
}

// O comércio tem tudo do morador e mais "Meu negócio" (o selo fica dentro dele).
MENU_POR_PAPEL.comercio = [
  ...MENU_POR_PAPEL.morador.slice(0, 2),
  { id: 'negocio', rotulo: 'Meu negócio', Icone: IconeLoja, para: '/negocio' },
  ...MENU_POR_PAPEL.morador.slice(2).filter((item) => item.id !== 'selo'),
]

// Diz quais abas existem para um papel (para a página não abrir uma aba que não é dela).
// Recebe o papel.
// Devolve a lista de abas.
export function abasDoPapel(papel) {
  return (MENU_POR_PAPEL[papel] || MENU_POR_PAPEL.morador).filter((item) => item.aba).map((item) => item.aba)
}

