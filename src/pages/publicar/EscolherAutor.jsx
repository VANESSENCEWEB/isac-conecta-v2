// "Qual desses é você?" (D16)
// Aparece depois de importar o .txt do grupo, quando a conversa tem mais de uma pessoa.
// A pessoa escolhe o próprio nome e só as mensagens dela vão para a IA.
// As mensagens dos outros nem saem do celular: os anúncios deles ficam com o ISAC (convites, D15).

// Texto "12 mensagens", no singular quando for uma.
// Recebe a quantidade.
// Devolve a frase.
function textoDasMensagens(quantidade) {
  return quantidade === 1 ? '1 mensagem' : `${quantidade} mensagens`
}

// A lista de quem escreveu na conversa, para escolher uma pessoa.
// Recebe os autores (de listarAutores), o nome sugerido (ou vazio),
// a função de escolher e a de cancelar a importação.
// Devolve o bloco com a pergunta e um botão por pessoa.
export default function EscolherAutor({ autores, sugerido, onEscolher, onCancelar }) {
  // A sugestão vem primeiro; o resto segue a ordem de quem mais escreveu.
  const ordenados = [
    ...autores.filter((autor) => autor.nome === sugerido),
    ...autores.filter((autor) => autor.nome !== sugerido),
  ]

  return (
    <section className="publicar__autores" aria-labelledby="titulo-autores">
      <h2 id="titulo-autores">Qual desses é você?</h2>
      <p>
        Encontramos {autores.length} pessoas nesta conversa. Escolha o seu nome: só as suas mensagens vão
        para a IA. As dos outros ficam no seu celular e não são enviadas.
      </p>

      <ul className="publicar__autores-lista">
        {ordenados.map((autor) => {
          const ehSugerido = autor.nome === sugerido

          return (
            <li key={autor.nome}>
              <button
                type="button"
                className={ehSugerido ? 'publicar__autor publicar__autor--sugerido' : 'publicar__autor'}
                onClick={() => onEscolher(autor.nome)}
              >
                <span className="publicar__autor-nome">{autor.nomeParaMostrar || 'Sem nome'}</span>
                <span className="publicar__autor-qtd">
                  {ehSugerido ? 'Parece ser você · ' : ''}
                  {textoDasMensagens(autor.mensagens)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <button type="button" className="publicar__autores-cancelar" onClick={onCancelar}>
        Não estou na lista · escolher outro arquivo
      </button>
    </section>
  )
}
