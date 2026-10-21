import { useState } from 'react'
import { mascararTelefonesNoTexto } from './roteiro.js'

const POR_VEZ = 10 // quantas mensagens aparecem antes do "Mostrar mais"

const TEXTO_DO_MOTIVO = {
  conversa: 'Conversa comum',
  ia: 'A IA achou que não é anúncio',
}

// Lista das mensagens que não viraram anúncio, para a pessoa conferir.
// Recebe:
//   ignoradas  → lista { indice, texto, motivo } que a função devolveu
//   total      → quantas foram ignoradas no total (pode ser mais que a lista)
//   incluindo  → índices que estão sendo analisados agora ("Montando…")
//   incluidas  → lista { indice, titulo } das que já viraram anúncio
//   erro       → frase de erro da última tentativa, ou ''
//   onIncluir  → função chamada com a mensagem quando a pessoa toca em "É anúncio"
// Devolve a seção com a lista. Os telefones aparecem com o fim escondido (••••).
export default function ConversasIgnoradas({ ignoradas, total, incluindo, incluidas, erro, onIncluir }) {
  const [quantas, setQuantas] = useState(POR_VEZ)
  const visiveis = ignoradas.slice(0, quantas)
  const faltam = ignoradas.length - visiveis.length

  return (
    <section id="conversas-ignoradas" className="ignoradas" aria-labelledby="ignoradas-titulo">
      <h2 id="ignoradas-titulo" className="ignoradas__titulo">Conversas que ficaram de fora</h2>
      <p className="ignoradas__ajuda">
        Confira se algum anúncio passou batido. Toque em <strong>É anúncio</strong> e a IA monta o card dele.
      </p>

      {/* Avisos de inclusão e de erro: lidos pelo leitor de tela quando mudam */}
      <div className="ignoradas__avisos" aria-live="polite">
        {incluidas.map((item) => (
          <p key={item.indice} className="ignoradas__incluida">✓ Incluído: {item.titulo}. Ele está na lista de anúncios.</p>
        ))}
        {erro ? <p className="ignoradas__erro">{erro}</p> : null}
      </div>

      {ignoradas.length === 0 ? (
        <p className="ignoradas__vazio">Nenhuma conversa ficou de fora.</p>
      ) : (
        <ul className="ignoradas__lista">
          {visiveis.map((mensagem) => {
            const ocupada = incluindo.includes(mensagem.indice)
            return (
              <li key={mensagem.indice} className="ignoradas__item">
                <p className="ignoradas__texto">{mascararTelefonesNoTexto(mensagem.texto)}</p>
                <div className="ignoradas__rodape">
                  <span className={`ignoradas__motivo ignoradas__motivo--${mensagem.motivo}`}>
                    {TEXTO_DO_MOTIVO[mensagem.motivo] ?? 'Ignorada'}
                  </span>
                  <button
                    type="button"
                    className="ignoradas__botao"
                    disabled={ocupada}
                    aria-label={`Marcar como anúncio: ${mensagem.texto.slice(0, 40)}`}
                    onClick={() => onIncluir(mensagem)}
                  >
                    {ocupada ? 'Montando…' : 'É anúncio'}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {faltam > 0 ? (
        <button type="button" className="ignoradas__mais" onClick={() => setQuantas((atual) => atual + POR_VEZ)}>
          Mostrar mais {Math.min(POR_VEZ, faltam)} de {faltam}
        </button>
      ) : null}

      {total > ignoradas.length ? (
        <p className="ignoradas__nota">Mostrando as primeiras {ignoradas.length.toLocaleString('pt-BR')}.</p>
      ) : null}
    </section>
  )
}
