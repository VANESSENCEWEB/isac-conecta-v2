import Botao from './Botao.jsx'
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

      {/* Botão padrão do app (mesmo tamanho e fonte dos outros), embaixo das miniaturas */}
      {cabeMais ? (
        <Botao
          tipo="secundario"
          className="botao--largo"
          desabilitado={otimizando}
          onClick={() => campoRef.current?.click()}
        >
          {otimizando ? 'Otimizando…' : fotos.length === 0 ? 'Adicionar foto' : 'Adicionar mais fotos'}
        </Botao>
      ) : null}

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

      <p className="seletor-fotos__ajuda">
        Até {FOTOS_POR_ANUNCIO} fotos. A primeira é a capa. O app deixa cada foto leve antes de enviar
        {economia.antes > economia.depois && economia.depois > 0
          ? ` (${textoDoTamanho(economia.antes)} → ${textoDoTamanho(economia.depois)}).`
          : '.'}
      </p>

      {erro ? <p className="seletor-fotos__erro" role="alert">{erro}</p> : null}
    </div>
  )
}
