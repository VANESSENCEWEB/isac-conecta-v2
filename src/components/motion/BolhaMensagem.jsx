import { mascararTelefonesNoTexto, separarTrechos } from './roteiro.js'

// Uma mensagem do grupo, como no WhatsApp.
// Recebe:
//   texto   → a mensagem (sem o nome de quem escreveu)
//   preco   → o preço que a IA achou, para destacar
//   estado  → 'entrando', 'lendo', 'lida' ou 'esqueleto' (cinza, enquanto espera a resposta)
//   chips   → lista de { rotulo, tipo } que aparecem embaixo ("A IA achou: ...")
//   antiga  → true para as bolhas mais velhas: no celular elas ficam escondidas (cabem só 3)
// Devolve a bolha. Os telefones aparecem com o fim escondido (••••).
export default function BolhaMensagem({ texto = '', preco = null, estado = 'entrando', chips = [], antiga = false }) {
  if (estado === 'esqueleto') {
    return (
      <div className="bolha bolha--esqueleto" aria-hidden="true">
        <span className="bolha__linha" />
        <span className="bolha__linha bolha__linha--curta" />
      </div>
    )
  }

  const trechos = separarTrechos(mascararTelefonesNoTexto(texto), preco)
  const pintar = estado === 'lendo' || chips.length > 0

  return (
    <div className={`bolha bolha--${estado}${antiga ? ' bolha--antiga' : ''}`}>
      {estado === 'lendo' ? (
        <span className="bolha__selo" aria-hidden="true">IA lendo</span>
      ) : null}

      <p className="bolha__texto">
        {trechos.map((trecho, indice) =>
          trecho.tipo && pintar ? (
            <mark key={indice} className={`bolha__marca bolha__marca--${trecho.tipo}`}>{trecho.texto}</mark>
          ) : (
            <span key={indice}>{trecho.texto}</span>
          ),
        )}
      </p>

      {chips.length > 0 ? (
        <p className="bolha__achados">
          <span className="bolha__achados-rotulo">A IA achou:</span>
          {chips.map((chip, indice) => (
            <span
              key={chip.rotulo}
              className={`bolha__chip bolha__chip--${chip.tipo}`}
              style={{ animationDelay: `${indice * 120}ms` }}
            >
              {chip.rotulo}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  )
}
