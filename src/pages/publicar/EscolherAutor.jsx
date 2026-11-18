// "Qual desses é você?" (D16)
// Aparece depois de importar o .txt do grupo, quando a conversa tem mais de uma pessoa.
// A pessoa escolhe o próprio nome e só as mensagens dela vão para a IA.
// As mensagens dos outros nem saem do celular: os anúncios deles ficam com o ISAC (convites, D15).

import { useState } from 'react'
import Botao from '../../components/Botao.jsx'
import { filtrarAutores } from '../../utils/conversaWhatsApp.js'

// Quantas pessoas aparecem antes de "Mostrar todos" (quando não há busca)
const PESSOAS_NA_LISTA = 8

// Texto "12 mensagens", no singular quando for uma.
// Recebe a quantidade.
// Devolve a frase.
function textoDasMensagens(quantidade) {
  return quantidade === 1 ? '1 mensagem' : `${quantidade} mensagens`
}

// Uma pessoa da lista: um botão com o nome e quantas mensagens ela mandou.
// Recebe o autor e a função de escolher.
// Devolve o item da lista.
function ItemDeAutor({ autor, onEscolher }) {
  return (
    <li>
      <button type="button" className="publicar__autor" onClick={() => onEscolher(autor.nome)}>
        <span className="publicar__autor-nome">{autor.nomeParaMostrar || 'Sem nome'}</span>
        <span className="publicar__autor-qtd">{textoDasMensagens(autor.mensagens)}</span>
      </button>
    </li>
  )
}

// A lista de quem escreveu na conversa, para escolher uma pessoa.
// Recebe os autores (de listarAutores), o nome sugerido (ou vazio),
// a função de escolher e a de cancelar a importação.
// Devolve: a sugestão em destaque ("Sim, sou eu"), a busca e a lista com poucas pessoas por vez.
export default function EscolherAutor({ autores, sugerido, onEscolher, onCancelar }) {
  const [busca, setBusca] = useState('')
  const [mostrarTodos, setMostrarTodos] = useState(false)

  const autorSugerido = autores.find((autor) => autor.nome === sugerido) || null
  // A sugestão sai da lista de baixo, porque já está no destaque
  const outros = autores.filter((autor) => autor.nome !== sugerido)
  const encontrados = filtrarAutores(outros, busca)
  const buscando = busca.trim().length > 0
  const visiveis = buscando || mostrarTodos ? encontrados : encontrados.slice(0, PESSOAS_NA_LISTA)
  const escondidos = encontrados.length - visiveis.length
  // Com poucas pessoas a busca só atrapalha
  const mostrarBusca = outros.length > 5

  return (
    <section className="publicar__autores" aria-labelledby="titulo-autores">
      <h2 id="titulo-autores">{autorSugerido ? 'Você é esta pessoa?' : 'Qual desses é você?'}</h2>
      <p>
        Encontramos {autores.length} pessoas nesta conversa. Só as mensagens de quem você escolher vão
        para a IA. As dos outros ficam no seu celular. O WhatsApp do anúncio é sempre o da sua conta.
      </p>

      {autorSugerido ? (
        <div className="publicar__autor-sugestao">
          <p className="publicar__autor-sugestao-nome">
            <strong>{autorSugerido.nomeParaMostrar || 'Sem nome'}</strong>
            <span>Parece ser você · {textoDasMensagens(autorSugerido.mensagens)}</span>
          </p>
          <Botao tipo="destaque" className="botao--largo" onClick={() => onEscolher(autorSugerido.nome)}>
            Sim, sou eu
          </Botao>
        </div>
      ) : null}

      {outros.length > 0 ? (
        <>
          <h3 className="publicar__autores-subtitulo">{autorSugerido ? 'Não é você? Procure seu nome' : 'Procure seu nome'}</h3>

          {mostrarBusca ? (
            <div className="campo">
              <label htmlFor="busca-autor">Buscar pelo nome, apelido ou número</label>
              <input
                id="busca-autor"
                type="search"
                inputMode="search"
                autoComplete="off"
                placeholder="Digite uma letra ou parte do nome"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
              />
            </div>
          ) : null}

          <ul className="publicar__autores-lista">
            {visiveis.map((autor) => (
              <ItemDeAutor key={autor.nome} autor={autor} onEscolher={onEscolher} />
            ))}
          </ul>

          {buscando && encontrados.length === 0 ? (
            <p role="status">Ninguém com “{busca.trim()}”. Tente outra letra ou outro pedaço do nome.</p>
          ) : null}

          {escondidos > 0 ? (
            <Botao tipo="secundario" className="botao--largo" onClick={() => setMostrarTodos(true)}>
              Mostrar todas as {encontrados.length} pessoas
            </Botao>
          ) : null}
        </>
      ) : null}

      <button type="button" className="publicar__autores-cancelar" onClick={onCancelar}>
        Não estou na lista · escolher outro arquivo
      </button>
    </section>
  )
}
