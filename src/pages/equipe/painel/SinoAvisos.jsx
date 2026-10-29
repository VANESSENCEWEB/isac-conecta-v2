import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconeSino } from '../../../components/Icones.jsx'

// Sino de avisos do painel: um botão com o número de avisos e, ao tocar,
// uma lista do que a equipe precisa fazer (cada aviso leva para a tela certa).
// Recebe a lista de avisos [{ id, nivel, texto, para }] (de avisosDoPainel).
// Devolve o botão e a lista.
export default function SinoAvisos({ avisos }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)
  const graves = avisos.filter((aviso) => aviso.nivel === 'alerta').length

  // Fecha a lista ao tocar fora dela ou apertar Esc.
  useEffect(() => {
    if (!aberto) {
      return undefined
    }

    function tocouFora(evento) {
      if (caixa.current && !caixa.current.contains(evento.target)) {
        setAberto(false)
      }
    }

    function apertouEsc(evento) {
      if (evento.key === 'Escape') {
        setAberto(false)
      }
    }

    document.addEventListener('pointerdown', tocouFora)
    document.addEventListener('keydown', apertouEsc)
    return () => {
      document.removeEventListener('pointerdown', tocouFora)
      document.removeEventListener('keydown', apertouEsc)
    }
  }, [aberto])

  return (
    <div className="sino" ref={caixa}>
      <button
        type="button"
        className={graves ? 'sino__botao sino__botao--alerta' : 'sino__botao'}
        aria-expanded={aberto}
        aria-controls="sino-lista"
        aria-label={avisos.length ? `${avisos.length} aviso(s) da equipe` : 'Sem avisos'}
        onClick={() => setAberto((atual) => !atual)}
      >
        <IconeSino />
        {avisos.length ? <span className="sino__contador" aria-hidden="true">{avisos.length}</span> : null}
      </button>

      {aberto ? (
        <div className="sino__lista" id="sino-lista" role="region" aria-label="Avisos da equipe">
          <p className="sino__titulo">Avisos de hoje</p>
          {avisos.length === 0 ? (
            <p className="sino__vazio">Tudo em dia. Nenhum aviso agora. 🎉</p>
          ) : (
            <ul>
              {avisos.map((aviso) => (
                <li key={aviso.id}>
                  <Link className={`sino__aviso sino__aviso--${aviso.nivel}`} to={aviso.para} onClick={() => setAberto(false)}>
                    <span className="sino__ponto" aria-hidden="true" />
                    {aviso.texto}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
