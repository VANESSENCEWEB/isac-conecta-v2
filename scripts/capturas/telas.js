// =============================================================================
// LISTA DAS TELAS (a fonte da galeria docs/TELAS.md)
//
// Cada tela tem DOIS status: um para o celular e outro para o computador.
// É AQUI que você marca o que já conferiu:
//   status:  como está no CELULAR
//   desktop: como está no COMPUTADOR
// Valores possíveis:
//   'conferida'      → ✅ Conferida (está igual ao Figma / do jeito que você quer)
//   'conferir'       → 🔍 A conferir (ainda não olhamos com calma)
//   'ajuste'         → 🟡 Em ajuste (achou algo para corrigir; anote em "nota")
//   'falta'          → ⬜ Falta fazer (a versão ainda não existe)
//   'nao-se-aplica'  → ➖ Não se aplica (ex.: o menu ☰ só existe no celular)
//
// Depois rode:
//   npm run galeria   → só refaz a página docs/TELAS.md (rápido, sem tirar fotos)
//   npm run capturas  → tira as fotos de novo (celular + computador + mockup) E refaz a página
//
// Campos de cada tela:
//   arquivo: nome das imagens (ficam em docs/telas/<perfil>/):
//              <arquivo>.jpg         → foto do celular
//              <arquivo>-mockup.jpg  → computador + celular juntos, na moldura
//   nome:    o que aparece embaixo da foto
//   rota:    o endereço da tela no site
//   abrir:   (opcional) um passo antes da foto:
//              'menu'               → abre o menu ☰ (só no celular)
//              'primeiroAnuncio'    → abre o 1º anúncio da vitrine
//              'primeiroMeuAnuncio' → abre o 1º anúncio de "Meus anúncios"
//              'primeiroDaFila'     → abre o 1º anúncio da fila da equipe
//   nota:    (opcional) um lembrete curto, aparece na galeria
//
// "conta" do grupo diz se precisa entrar antes (morador, comercio, equipe)
// ou null para quem está sem conta. As senhas das contas de teste ficam no .env,
// NUNCA aqui (veja o .env.example).
//
// De fora, de propósito: "Usuários" e "Conta da equipe", porque mostram
// nome e telefone de pessoas reais (LGPD). Essas telas não vão para o GitHub.
// =============================================================================

export const STATUS = {
  conferida: '✅ Conferida',
  conferir: '🔍 A conferir',
  ajuste: '🟡 Em ajuste',
  falta: '⬜ Falta fazer',
  'nao-se-aplica': '➖ Não se aplica',
}

export const GRUPOS = [
  {
    perfil: 'visitante',
    titulo: '👀 Visitante (sem conta)',
    conta: null,
    telas: [
      { arquivo: '01-inicio', nome: 'Início', rota: '/', status: 'conferida' },
      { arquivo: '02-menu', nome: 'Menu ☰', rota: '/', abrir: 'menu', status: 'conferida', desktop: 'nao-se-aplica' },
      { arquivo: '03-vitrine', nome: 'Vitrine', rota: '/vitrine', status: 'conferida' },
      { arquivo: '04-detalhe', nome: 'Detalhe do anúncio', rota: '/vitrine', abrir: 'primeiroAnuncio', status: 'conferida' },
      { arquivo: '05-entre-para-publicar', nome: 'Entre para publicar', rota: '/publicar', status: 'conferir' },
      { arquivo: '06-entre-para-salvar', nome: 'Entre para ver seus salvos', rota: '/perfil?aba=salvos', status: 'conferida' },
      { arquivo: '07-entrar', nome: 'Entrar', rota: '/entrar', status: 'conferir' },
      { arquivo: '08-cadastro', nome: 'Criar conta', rota: '/cadastro', status: 'conferir' },
      { arquivo: '09-termos', nome: 'Termos de uso', rota: '/termos', status: 'conferir' },
      { arquivo: '10-privacidade', nome: 'Política de privacidade', rota: '/privacidade', status: 'conferir' },
      { arquivo: '11-termo-destaque', nome: 'Termo de Destaque', rota: '/termo-destaque', status: 'conferir' },
      { arquivo: '12-entrar-equipe', nome: 'Entrar da equipe ISAC', rota: '/equipe/entrar', status: 'conferir' },
      { arquivo: '13-recuperar-senha', nome: 'Esqueci minha senha', rota: '/recuperar-senha', status: 'conferir' },
    ],
  },
  {
    perfil: 'morador',
    titulo: '🏠 Morador',
    conta: 'morador',
    telas: [
      { arquivo: '01-vitrine', nome: 'Vitrine (com conta)', rota: '/vitrine', status: 'conferir' },
      { arquivo: '02-publicar', nome: 'Publicar', rota: '/publicar', status: 'conferir' },
      { arquivo: '03-meus-anuncios', nome: 'Meus anúncios', rota: '/meus-anuncios', status: 'conferir' },
      { arquivo: '04-meu-anuncio', nome: 'Meu anúncio', rota: '/meus-anuncios', abrir: 'primeiroMeuAnuncio', status: 'conferir' },
      { arquivo: '05-perfil', nome: 'Perfil', rota: '/perfil', status: 'conferir' },
      { arquivo: '06-salvos', nome: 'Salvos', rota: '/perfil?aba=salvos', status: 'conferir' },
    ],
  },
  {
    perfil: 'comercio',
    titulo: '🏪 Comércio',
    conta: 'comercio',
    telas: [
      { arquivo: '01-area-do-comercio', nome: 'Área do comércio', rota: '/negocio', status: 'conferir' },
      { arquivo: '02-contratar-destaque', nome: 'Contratar destaque', rota: '/negocio/destaque', status: 'conferir' },
      { arquivo: '03-pedir-selo', nome: 'Pedir selo de verificado', rota: '/negocio/selo', status: 'conferir' },
      { arquivo: '04-perfil', nome: 'Perfil', rota: '/perfil', status: 'conferir' },
    ],
  },
  {
    perfil: 'equipe',
    titulo: '🛡️ Equipe ISAC',
    conta: 'equipe',
    telas: [
      { arquivo: '01-fila', nome: 'Fila de moderação', rota: '/equipe/fila', status: 'conferir' },
      { arquivo: '02-analise', nome: 'Análise do anúncio', rota: '/equipe/fila', abrir: 'primeiroDaFila', status: 'conferir' },
      { arquivo: '03-convites', nome: 'Convites', rota: '/equipe/convites', status: 'conferir' },
      { arquivo: '04-importar', nome: 'Importar o grupo', rota: '/equipe/convites/importar', status: 'conferir' },
      { arquivo: '05-denuncias', nome: 'Denúncias', rota: '/equipe/denuncias', status: 'conferir' },
      { arquivo: '06-selos', nome: 'Selos e destaques', rota: '/equipe/selos', status: 'conferir' },
      { arquivo: '07-painel', nome: 'Painel de impacto', rota: '/equipe/painel', status: 'conferir' },
      { arquivo: '08-categorias', nome: 'Categorias', rota: '/equipe/categorias', status: 'conferir' },
      { arquivo: '09-perfil', nome: 'Perfil da equipe', rota: '/perfil', status: 'conferir' },
    ],
  },
]
