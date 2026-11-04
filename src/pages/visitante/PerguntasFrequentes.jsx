import { Link } from 'react-router-dom'
import './PerguntasFrequentes.css'

// As perguntas e respostas. Seguem as regras do produto (docs/10-decisoes.md):
// moderação de todo anúncio, responsabilidade de quem publica, contato pelo WhatsApp
// e destaque pago só para o comércio (Semanal R$ 15, Mensal R$ 30).
const PERGUNTAS = [
  {
    pergunta: 'É grátis?',
    resposta: 'Sim. Anunciar e procurar é grátis. O comércio pode pagar um destaque para aparecer no topo da vitrine (R$ 15 por semana ou R$ 30 por mês), e esse valor ajuda o Instituto.',
  },
  {
    pergunta: 'Preciso sair do grupo do WhatsApp?',
    resposta: 'Não. Você continua no grupo. O ISAC Conecta só organiza os anúncios num lugar, para quem procura achar rápido, sem rolar mil mensagens.',
  },
  {
    pergunta: 'Como a IA ajuda?',
    resposta: 'Você cola a mensagem que já mandou no grupo ou escreve do seu jeito, e a IA monta o anúncio: escreve um texto melhor e separa título, preço, categoria e bairro num card arrumado. Ela também avisa quando algo parece golpe. Você confere tudo antes de enviar.',
  },
  {
    pergunta: 'Quem confere os anúncios?',
    resposta: 'A equipe do ISAC. Todo anúncio passa pela moderação antes de aparecer na vitrine. Se precisar de ajuste, você recebe o motivo e pode corrigir.',
  },
  {
    pergunta: 'Como falo com quem anunciou?',
    resposta: 'Direto pelo WhatsApp de quem anunciou, pelo botão do anúncio. A conversa e a venda são entre vocês: o ISAC não intermedia o pagamento.',
  },
  {
    pergunta: 'De quem é a responsabilidade pelo anúncio?',
    resposta: 'De quem publica. O ISAC confere o anúncio, mas quem anuncia responde pelo que oferece. E qualquer pessoa pode denunciar o que parecer errado.',
    link: { rotulo: 'Ler os Termos de uso', para: '/termos' },
  },
  {
    pergunta: 'O que é o selo Verificado?',
    resposta: 'É para comércios do bairro. O ISAC confere os dados e a foto da fachada; aprovado, o perfil ganha o selo e passa mais confiança.',
  },
]

// Ícone da setinha do acordeão (gira quando abre, pelo CSS).
function IconeSetinha() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Perguntas frequentes em acordeão: a pessoa abre e fecha cada uma quando quiser.
// Usa <details> e <summary> do próprio HTML: funciona com teclado e leitor de tela sem JavaScript.
// O atributo "name" igual em todas faz abrir uma por vez (quando uma abre, a outra fecha).
// No computador são duas colunas: o título à esquerda e as perguntas à direita, na mesma altura.
// Não recebe propriedades.
// Devolve a seção.
export default function PerguntasFrequentes() {
  return (
    <section id="perguntas" className="inicio__bloco perguntas" aria-labelledby="titulo-perguntas">
      {/* No computador: esta coluna fica à esquerda, com o título grande no meio da altura. */}
      <div className="perguntas__topo">
        <span className="perguntas__selo" aria-hidden="true">?</span>
        <h2 id="titulo-perguntas">Perguntas frequentes</h2>
        <p>Ficou alguma dúvida? Talvez ela esteja aqui. Toque numa pergunta para ver a resposta.</p>
      </div>

      <div className="perguntas__lista">
        {PERGUNTAS.map((item) => (
          <details key={item.pergunta} className="perguntas__item" name="perguntas-frequentes">
            <summary>
              <span>{item.pergunta}</span>
              <span className="perguntas__setinha">
                <IconeSetinha />
              </span>
            </summary>
            <div className="perguntas__resposta">
              <p>{item.resposta}</p>
              {item.link ? <Link to={item.link.para}>{item.link.rotulo}</Link> : null}
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
