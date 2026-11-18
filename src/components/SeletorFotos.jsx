import Alerta from './Alerta.jsx'
import { useRef } from 'react'
import { FOTOS_POR_ANUNCIO, textoDoTamanho } from '../utils/otimizarFoto.js'
import './SeletorFotos.css'

// Escolher até 4 fotos, com a prévia e o botão de tirar cada uma.
// A otimização (diminuir e converter para WebP) acontece fora daqui, em quem usa o componente.
// Recebe:
//   id: um texto único, para ligar o rótulo ao campo;
//   fotos: [{ chave, url, tamanhoOriginal?, tamanhoFinal? }];
//   obrigatoria: se mostra "(obrigatória)";
//   otimizando: se mostra "Otimizando…";
//   erro: a frase de erro, ou vazio;
//   onEscolher(arquivos): recebe os arquivos escolhidos;
//   onRemover(chave): tira uma foto.
// Devolve o bloco das fotos.
export default function SeletorFotos({ id, fotos, obrigatoria = false, otimizando = false, erro = '', onEscolher, onRemover }) {
  const campoRef = useRef(null)
  const cabeMais = fotos.length < FOTOS_POR_ANUNCIO
  const economia = fotos.reduce(
    (total, foto) => ({ antes: total.antes + (foto.tamanhoOriginal || 0), depois: total.depois + (foto.tamanhoFinal || 0) }),
    { antes: 0, depois: 0 },
  )

  // Instruções que aparecem dentro da área tracejada
  const textoDeAjuda = `Até ${FOTOS_POR_ANUNCIO} fotos. A primeira é a capa. O app deixa cada foto leve antes de enviar${
    economia.antes > economia.depois && economia.depois > 0
      ? ` (${textoDoTamanho(economia.antes)} → ${textoDoTamanho(economia.depois)}).`
      : '.'
  }`

  // Lê os arquivos escolhidos e limpa o campo, para dar para escolher a mesma foto de novo.
  // Recebe a mudança do input.
  // Não devolve valor.
  function aoEscolher(evento) {
    const arquivos = [...(evento.target.files || [])]
    evento.target.value = ''

    if (arquivos.length) {
      onEscolher(arquivos)
    }
  }

  return (
    <div className={erro ? 'seletor-fotos seletor-fotos--invalido' : 'seletor-fotos'}>
      <p className="seletor-fotos__rotulo" id={`${id}-rotulo`}>
        Fotos {obrigatoria ? <span>(obrigatória: pelo menos 1)</span> : <span>(opcional)</span>}
      </p>

      {fotos.length > 0 ? (
      <ul className="seletor-fotos__lista" aria-labelledby={`${id}-rotulo`}>
        {fotos.map((foto, posicao) => (
          <li key={foto.chave} className="seletor-fotos__item">
            <img src={foto.url} alt={`Foto ${posicao + 1}`} />
            {posicao === 0 ? <span className="seletor-fotos__capa">Capa</span> : null}
            <button type="button" className="seletor-fotos__tirar" aria-label={`Tirar a foto ${posicao + 1}`} onClick={() => onRemover(foto.chave)}>
              ×
            </button>
          </li>
        ))}
      </ul>
      ) : null}

      {/* Área tracejada (padrão de apps): um botão grande com câmera e as instruções dentro.
          Toda a área é clicável e tem mais de 44px de altura. */}
      {cabeMais ? (
        <button
          type="button"
          className="seletor-fotos__area"
          disabled={otimizando}
          onClick={() => campoRef.current?.click()}
        >
          <span className="seletor-fotos__camera" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" focusable="false">
              <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M4 8h3l2-2.5h6L17 8h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />
            </svg>
          </span>
          <span className="seletor-fotos__area-titulo">
            {otimizando ? 'Otimizando…' : fotos.length === 0 ? 'Adicionar foto' : 'Adicionar mais fotos'}
          </span>
          <span className="seletor-fotos__area-texto">{textoDeAjuda}</span>
        </button>
      ) : (
        <p className="seletor-fotos__ajuda">{textoDeAjuda}</p>
      )}

      <input
        ref={campoRef}
        id={id}
        className="seletor-fotos__campo"
        type="file"
        accept="image/*"
        multiple
        aria-label="Escolher fotos do anúncio"
        onChange={aoEscolher}
      />

      {/* Aviso padrão do app: vermelho quando falta a foto na hora de enviar, amarelo antes disso */}
      {erro ? (
        <Alerta tipo="erro" titulo="Falta a foto">
          <strong>{erro}</strong>
        </Alerta>
      ) : obrigatoria && fotos.length === 0 ? (
        <Alerta tipo="atencao" titulo="Foto obrigatória">
          <strong>Produtos e imóveis</strong> precisam de <strong>pelo menos 1 foto</strong> para seguir para a moderação.
        </Alerta>
      ) : null}
    </div>
  )
}
