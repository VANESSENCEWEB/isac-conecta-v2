// =============================================================================
// TEXTOS DOS PAINÉIS VERDES DO CÓDIGO DE RECUPERAÇÃO (só aparecem no computador)
// Cada painel é uma lista [{ Icone, titulo, texto }], no formato do PainelConta.
// Ficam aqui, fora das telas, para as telas ficarem curtas e os textos num lugar só.
// =============================================================================

import { IconeCadeado, IconeEscudo, IconeVerificado } from '../../components/Icones.jsx'

// Painel da tela "Anote seu código" (cadastro) e "Anote o código novo" (depois de trocar a senha).
export const ITENS_ANOTAR_CODIGO = [
  {
    Icone: IconeCadeado,
    titulo: 'É a sua chave reserva.',
    texto: 'Se esquecer a senha, você usa o código para criar uma nova, sem esperar ninguém.',
  },
  {
    Icone: IconeEscudo,
    titulo: 'Só você tem acesso.',
    texto: 'O código não fica guardado em texto no ISAC: nem a equipe consegue ler.',
  },
  {
    Icone: IconeVerificado,
    titulo: 'Perdeu? Gere outro.',
    texto: 'Em Perfil, na aba Meus dados. O código antigo deixa de valer na hora.',
  },
]

// Painel da tela "Esqueci minha senha".
export const ITENS_RECUPERAR_SENHA = [
  {
    Icone: IconeCadeado,
    titulo: 'Código de 12 letras e números.',
    texto: 'É o que você anotou ao criar a conta, ou gerou em Perfil, na aba Meus dados.',
  },
  {
    Icone: IconeVerificado,
    titulo: 'Cada código vale uma vez.',
    texto: 'Ao trocar a senha, nasce um código novo para você anotar.',
  },
  {
    Icone: IconeEscudo,
    titulo: 'Protegido contra tentativas.',
    texto: 'Depois de 5 erros seguidos, a conta espera 30 minutos antes de aceitar outro.',
  },
]
