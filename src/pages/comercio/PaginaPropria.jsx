import { IconeLoja } from '../../components/Icones.jsx'

// O que a página própria vai ter (próximas fases do README). Ainda não existe: é só o anúncio.
const PASSOS = [
  { titulo: 'Link do seu comércio', texto: 'Uma página com os seus anúncios aprovados, para mandar no grupo do bairro.' },
  { titulo: 'Catálogo digital', texto: 'Cole a mensagem e a IA separa itens e preços. Você revisa antes de publicar.' },
  { titulo: 'Modelos por negócio', texto: 'Um visual para cada tipo de comércio.' },
]

// Chamada "Página própria · Em breve": os próximos passos e uma prévia desenhada da página.
// Não tem botão nem link de propósito, para ninguém achar que já funciona.
// Recebe o nome do comércio (ou vazio).
// Devolve a seção.
export default function PaginaPropria({ nome }) {
  return (
    <section className="pagina-propria" aria-labelledby="titulo-pagina-propria">
      <div className="pagina-propria__texto">
        <span className="pagina-propria__selo">Em breve</span>
        <h2 id="titulo-pagina-propria">Página própria do seu comércio</h2>
        <p>O grupo continua sendo o lugar da conversa. A sua página guarda o que você vende.</p>
        <ol>
          {PASSOS.map((passo, posicao) => (
            <li key={passo.titulo} style={{ '--ordem': posicao }}>
              <span aria-hidden="true">{posicao + 1}</span>
              <div>
                <strong>{passo.titulo}</strong>
                {passo.texto}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Prévia só de enfeite: mostra a ideia, sem endereço de verdade. */}
      <div className="previa-pagina" aria-hidden="true">
        <p className="previa-pagina__endereco">ISAC Conecta / seu-comercio</p>
        <div className="previa-pagina__capa">
          <span><IconeLoja /></span>
          <strong>{nome || 'Seu comércio'}</strong>
        </div>
        <div className="previa-pagina__itens">
          {[0, 1, 2, 3].map((numero) => (
            <i key={numero} style={{ '--ordem': numero }} />
          ))}
        </div>
        <span className="previa-pagina__botao">Copiar link pro grupo</span>
      </div>
    </section>
  )
}
