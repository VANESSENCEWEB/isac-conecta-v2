import { emReais, PLANOS_DE_DESTAQUE } from '../../utils/comercio.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import FotoDoProduto from './FotoDoProduto.jsx'

// Passo 1: escolher o anúncio tocando na foto dele.
// Recebe os anúncios, o id escolhido e a função de escolher.
// Devolve o grupo de opções (radio: funciona com teclado e leitor de tela).
export function EscolhaDoAnuncio({ anuncios, escolhido, aoEscolher }) {
  return (
    <fieldset className="passo">
      <legend><span className="passo__numero">1</span> Qual anúncio?</legend>
      <div className="escolha-anuncios">
        {anuncios.map((anuncio) => {
          const preco = formatarPreco(anuncio)
          return (
            <label key={anuncio.id} className="escolha-anuncio">
              <input type="radio" name="anuncio" checked={escolhido === anuncio.id} onChange={() => aoEscolher(anuncio.id)} />
              <FotoDoProduto produto={anuncio} />
              <strong>{anuncio.titulo}</strong>
              <span>{preco.principal}{preco.sufixo}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

// Passo 2: escolher o plano.
// Recebe o id do plano escolhido e a função de escolher.
// Devolve o grupo de opções.
export function EscolhaDoPlano({ escolhido, aoEscolher }) {
  return (
    <fieldset className="passo">
      <legend><span className="passo__numero">2</span> Qual plano?</legend>
      <div className="escolha-planos">
        {PLANOS_DE_DESTAQUE.map((plano) => (
          <label key={plano.id} className="plano-opcao">
            <input type="radio" name="plano" checked={escolhido === plano.id} onChange={() => aoEscolher(plano.id)} />
            <span>
              <strong>{plano.id} · {emReais(plano.valor)}</strong>
              <span>{plano.resumo}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

// Prévia: como o anúncio escolhido vai aparecer em destaque.
// Recebe o anúncio (ou null).
// Devolve o cartão com brilho e selo.
export function PreviaEmDestaque({ anuncio }) {
  if (!anuncio) {
    return <p className="previa previa--vazia">Escolha um anúncio para ver como ele fica em destaque.</p>
  }

  const preco = formatarPreco(anuncio)

  return (
    // A "key" faz o cartão entrar de novo quando troca o anúncio.
    <div className="previa" key={anuncio.id}>
      <div className="previa__imagem">
        <FotoDoProduto produto={anuncio} />
        <span className="palco__selo">Destaque</span>
        <span className="palco__brilho" aria-hidden="true" />
      </div>
      <strong>{anuncio.titulo}</strong>
      <span>{preco.principal}{preco.sufixo}</span>
    </div>
  )
}
