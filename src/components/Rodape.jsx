import { Link } from 'react-router-dom'
import { linksDeContato } from '../dados/contatosIsac.js'
import useSairDaConta from '../hooks/useSairDaConta.js'
import { useSessao } from '../hooks/useSessao.js'
import { atalhosDaConta, nomeDoPerfil } from './itensNavegacao.js'
import './Rodape.css'

// O ano do © é lido uma vez, quando o site carrega (não muda a cada desenho da tela).
const ANO = new Date().getFullYear()

// Ícone de cada rede (WhatsApp, Instagram e e-mail). Escondido do leitor de tela.
// Recebe o id da rede.
// Devolve o desenho.
function IconeDaRede({ id }) {
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17" cy="7" r="1" fill="currentColor" />
      </svg>
    )
  }

  if (id === 'email') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="6" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19l1.2-3.6A7.5 7.5 0 1 1 9 18.3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

// Quantos atalhos da conta cabem na coluna do rodapé (o resto está no menu da conta).
const MAXIMO_DE_ATALHOS = 6

// Coluna da conta, só para quem entrou: os atalhos do perfil (morador, comércio ou equipe).
// No computador não existe a barra de baixo, então o rodapé também leva a essas páginas.
// Recebe o papel.
// Devolve a coluna { titulo, links }, ou null para o visitante.
function colunaDaConta(papel) {
  const itens = atalhosDaConta(papel).flatMap((grupo) => grupo.itens)

  if (!itens.length) {
    return null
  }

  return {
    titulo: nomeDoPerfil(papel),
    links: itens.slice(0, MAXIMO_DE_ATALHOS).map((item) => ({ rotulo: item.rotulo, para: item.para })),
  }
}

// Monta as colunas do rodapé.
// Recebe se a pessoa já entrou (quem entrou não precisa de "Entrar" nem de "Sou da equipe") e o papel.
// Devolve [{ titulo, links: [{ rotulo, para }] }].
function colunasDoRodape(logado, papel) {
  const ajuda = [{ rotulo: 'Perguntas frequentes', para: '/#perguntas' }]

  if (!logado) {
    ajuda.push({ rotulo: 'Entrar', para: '/entrar' }, { rotulo: 'Criar conta', para: '/cadastro' }, { rotulo: 'Sou da equipe ISAC', para: '/equipe/entrar' })
  }

  const conta = logado ? colunaDaConta(papel) : null
  const colunas = [
    {
      titulo: 'Explorar',
      links: [
        { rotulo: 'Vitrine do bairro', para: '/vitrine' },
        { rotulo: 'Como funciona', para: '/#como-funciona' },
        { rotulo: 'Anunciar grátis', para: '/publicar' },
        { rotulo: 'Para o comércio', para: '/#para-o-comercio' },
      ],
    },
    { titulo: 'Ajuda', links: ajuda },
    {
      titulo: 'Legal',
      links: [
        { rotulo: 'Termos de uso', para: '/termos' },
        { rotulo: 'Política de privacidade', para: '/privacidade' },
        { rotulo: 'Termo de Destaque', para: '/termo-destaque' },
      ],
    },
  ]

  // A coluna da conta vem primeiro: é o que quem entrou mais procura.
  return conta ? [conta, ...colunas] : colunas
}

// Rodapé de todas as páginas (fica no fim de cada página, não preso na tela).
// Verde da marca, organizado por seção:
//   • a marca ISAC Conecta, a frase e as redes (só as preenchidas em src/dados/contatosIsac.js);
//   • colunas Explorar, Ajuda e Legal (e, para quem entrou, a coluna do perfil antes delas);
//   • embaixo, o aviso de responsabilidade e o nome do Instituto.
// No celular as colunas ficam em duas por linha; no computador, tudo numa linha.
// Não recebe propriedades.
// Devolve o rodapé.
export default function Rodape() {
  const { logado, papel } = useSessao()
  const contatos = linksDeContato()
  const { saindo, aoSair, erro: erroAoSair } = useSairDaConta()

  return (
    <footer className="rodape">
      <div className="rodape__miolo">
        <div className="rodape__marca">
          <p className="rodape__nome">
            ISAC <span>Conecta</span>
          </p>
          <p className="rodape__frase">Os vizinhos do Cabo, num lugar só. Anúncio grátis e conferido pela equipe do ISAC.</p>

          {contatos.length ? (
            <ul className="rodape__redes" aria-label="Redes do ISAC">
              {contatos.map((contato) => (
                <li key={contato.id}>
                  <a href={contato.href} target="_blank" rel="noopener noreferrer" aria-label={contato.rotulo}>
                    <IconeDaRede id={contato.id} />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <nav className={logado ? 'rodape__colunas rodape__colunas--quatro' : 'rodape__colunas'} aria-label="Links do rodapé">
          {colunasDoRodape(logado, papel).map((coluna, indice) => (
            <div key={coluna.titulo} className="rodape__coluna">
              {/* Título da coluna como texto (não h2): o rodapé não entra no índice de títulos da página. */}
              <p className="rodape__titulo" id={`rodape-coluna-${indice}`}>
                {coluna.titulo}
              </p>
              <ul aria-labelledby={`rodape-coluna-${indice}`}>
                {coluna.links.map((link) => (
                  <li key={link.para}>
                    <Link to={link.para}>{link.rotulo}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {logado ? (
          <div className="rodape__sair">
            <button type="button" className="rodape__botao-sair" onClick={aoSair} disabled={saindo}>
              {saindo ? 'Saindo…' : 'Sair da conta'}
            </button>
            {erroAoSair ? <p role="alert">{erroAoSair}</p> : null}
          </div>
        ) : null}

        <div className="rodape__base">
          <p>Os anúncios são de responsabilidade de quem publica. Todo anúncio passa pela equipe do ISAC antes de aparecer.</p>
          <p>
            © {ANO} <strong>ISAC Conecta</strong> · Instituto Social e Ambiental do Cabo
          </p>
        </div>
      </div>
    </footer>
  )
}
