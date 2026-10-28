import { useState } from 'react'
import Botao from '../../components/Botao.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { chavesSemRepetidos, nomeDaCategoria } from '../../utils/rascunhoAnuncio.js'
import PassosPublicar from './PassosPublicar.jsx'
import './EscolherAnuncios.css'

// =============================================================================
// "ENCONTRAMOS 31 ANÚNCIOS. COMO VOCÊ QUER CONFERIR?"
// Aparece antes da revisão quando a IA acha muitos anúncios (4 ou mais).
// Duas saídas:
//   • "Escolher os que quero": uma lista curta com caixinhas. A pessoa marca só os
//     que ainda valem (pode ser um só) e o app descarta os outros de uma vez;
//   • "Conferir um por um": vai direto para a revisão de sempre, com todos.
// =============================================================================

// Frase "1 anúncio" / "31 anúncios".
// Recebe o número.
// Devolve a frase.
function anuncios(numero) {
  return numero === 1 ? '1 anúncio' : `${numero.toLocaleString('pt-BR')} anúncios`
}

// Texto do botão de manter.
// Recebe quantos estão marcados e o total.
// Devolve a frase, que já diz quantos vão ser descartados.
function textoDoManter(marcados, total) {
  if (marcados === 0) {
    return 'Marque pelo menos 1 anúncio'
  }

  const descartados = total - marcados
  return descartados > 0
    ? `Manter ${anuncios(marcados)} e descartar ${descartados}`
    : `Manter os ${anuncios(marcados)}`
}

// Uma das duas opções grandes do começo.
// Recebe o ícone (desenho SVG), o título, o texto, se é a recomendada e o clique.
// Devolve o botão grande.
function Opcao({ icone, titulo, texto, recomendada = false, onClick }) {
  return (
    <button type="button" className={recomendada ? 'escolher__opcao escolher__opcao--recomendada' : 'escolher__opcao'} onClick={onClick}>
      <span className="escolher__opcao-icone" aria-hidden="true">
        <svg viewBox="0 0 24 24">{icone}</svg>
      </span>
      <span className="escolher__opcao-texto">
        {recomendada ? <span className="escolher__selo">Mais rápido</span> : null}
        <strong>{titulo}</strong>
        <span>{texto}</span>
      </span>
      <span className="escolher__opcao-seta" aria-hidden="true">→</span>
    </button>
  )
}

// Uma linha da lista com caixinha.
// Recebe o rascunho, se está marcado, se é cópia de outro e o que fazer ao marcar.
// Devolve o item da lista.
function LinhaDoAnuncio({ rascunho, marcado, copia, onMarcar }) {
  const categoria = buscarCategoria(rascunho.categoria)

  return (
    <li>
      <label className={marcado ? 'escolher__linha escolher__linha--marcada' : 'escolher__linha'}>
        <input type="checkbox" checked={marcado} onChange={(evento) => onMarcar(evento.target.checked)} />
        <span className={`escolher__icone escolher__icone--${categoria.circulo}`} aria-hidden="true">
          <img src={categoria.icone} alt="" width="26" height="26" />
        </span>
        <span className="escolher__info">
          <strong>{rascunho.titulo || 'Sem título'}</strong>
          <span>
            {nomeDaCategoria(rascunho.categoria)}
            {rascunho.precoTexto ? ` · ${rascunho.precoTexto}` : ''}
            {rascunho.bairro ? ` · ${rascunho.bairro}` : ''}
          </span>
        </span>
        {copia ? <span className="escolher__etiqueta">Repetido</span> : null}
        {rascunho.alerta ? <span className="escolher__etiqueta escolher__etiqueta--alerta">Confira</span> : null}
      </label>
    </li>
  )
}

// A tela de escolha.
// Recebe os rascunhos, o voltar, o "conferir um por um" e o "manter só estes" (recebe as chaves).
// Devolve a pergunta e, se a pessoa quiser, a lista com caixinhas.
export default function EscolherAnuncios({ rascunhos, onVoltar, onConferirTodos, onManter }) {
  const [modo, setModo] = useState('perguntar') // 'perguntar' ou 'marcar'
  const [marcadas, setMarcadas] = useState(() => new Set())
  const total = rascunhos.length
  const umDeCada = new Set(chavesSemRepetidos(rascunhos))
  const temCopias = umDeCada.size < total

  // Marca ou desmarca um anúncio.
  // Recebe a chave e se ficou marcado.
  // Não devolve valor.
  function marcar(chave, ligado) {
    setMarcadas((atual) => {
      const nova = new Set(atual)
      if (ligado) {
        nova.add(chave)
      } else {
        nova.delete(chave)
      }
      return nova
    })
  }

  if (modo === 'perguntar') {
    return (
      <section className="publicar__bloco escolher">
        <PassosPublicar atual="revisao" titulo="Revisar anúncios" onVoltar={onVoltar} />

        <header className="publicar__intro">
          <h1>Encontramos {anuncios(total)}</h1>
          <p>Como você quer conferir? Nada vai para a vitrine sem passar pela equipe do ISAC.</p>
        </header>

        <div className="escolher__opcoes">
          <Opcao
            recomendada
            titulo="Escolher os que quero"
            texto="Marque só os anúncios que ainda valem (pode ser um só). Os outros saem sozinhos."
            icone={<path d="M5 12.5 9.5 17 19 7.5" />}
            onClick={() => setModo('marcar')}
          />
          <Opcao
            titulo="Conferir um por um"
            texto={`Ver os ${anuncios(total)}, ajustar e descartar o que não quiser.`}
            icone={
              <>
                <rect x="4" y="4" width="16" height="6" rx="2" />
                <rect x="4" y="14" width="16" height="6" rx="2" />
              </>
            }
            onClick={onConferirTodos}
          />
        </div>
      </section>
    )
  }

  return (
    <section className="publicar__bloco escolher">
      <PassosPublicar atual="revisao" titulo="Escolher anúncios" onVoltar={() => setModo('perguntar')} />

      <header className="publicar__intro">
        <h1>Quais ainda valem?</h1>
        <p>Toque para marcar. Depois você ainda confere os marcados antes de enviar.</p>
      </header>

      <div className="escolher__atalhos">
        <button type="button" onClick={() => setMarcadas(new Set(rascunhos.map((rascunho) => rascunho.chave)))}>
          Marcar todos
        </button>
        {temCopias ? (
          <button type="button" onClick={() => setMarcadas(new Set(umDeCada))}>
            Marcar um de cada (sem repetidos)
          </button>
        ) : null}
        <button type="button" onClick={() => setMarcadas(new Set())}>
          Desmarcar todos
        </button>
      </div>

      <ul className="escolher__lista">
        {rascunhos.map((rascunho) => (
          <LinhaDoAnuncio
            key={rascunho.chave}
            rascunho={rascunho}
            marcado={marcadas.has(rascunho.chave)}
            copia={!umDeCada.has(rascunho.chave)}
            onMarcar={(ligado) => marcar(rascunho.chave, ligado)}
          />
        ))}
      </ul>

      {/* Barra do fim, grudada embaixo: quantos estão marcados, o botão e a outra saída */}
      <div className="publicar__acao escolher__acao">
        <p className="escolher__contagem" aria-live="polite">
          <strong>{marcadas.size}</strong> de {total} marcados
        </p>
        <Botao tipo="primario" icone className="botao--largo" desabilitado={marcadas.size === 0} onClick={() => onManter([...marcadas])}>
          {textoDoManter(marcadas.size, total)}
        </Botao>
        <button type="button" className="escolher__todos" onClick={onConferirTodos}>
          Prefiro conferir um por um
        </button>
      </div>
    </section>
  )
}
