import { useEffect, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeSeta } from '../../components/Icones.jsx'
import { buscarCategoria } from '../../dados/categorias.js'
import { esquecerCategoriasLigadas } from '../../hooks/useCategoriasLigadas.js'
import { ligarCategoria, listarCategorias, moverCategoria } from '../../services/categorias.js'
import './Equipe.css'

// Uma linha da lista: ícone, nome, se está ligada, e os botões de ordem e de ligar.
// Recebe a categoria, a posição, o total, se está salvando e as ações.
// Devolve o item da lista.
function LinhaCategoria({ categoria, posicao, total, ocupado, onMover, onLigar }) {
  const visual = buscarCategoria(categoria.slug)

  return (
    <li className={categoria.ativa ? 'categoria-linha' : 'categoria-linha categoria-linha--desligada'}>
      <span className={`categoria-linha__icone categoria-linha__icone--${visual.circulo}`} aria-hidden="true">
        <img src={visual.icone} alt="" width="32" height="32" />
      </span>
      <span className="categoria-linha__nome">
        <strong>{categoria.nome}</strong>
        <span>{categoria.ativa ? 'Ligada: aparece na vitrine' : 'Desligada: some da vitrine com os anúncios dela'}</span>
      </span>
      <span className="categoria-linha__ordem">
        <button
          type="button"
          aria-label={`Subir ${categoria.nome}`}
          disabled={ocupado || posicao === 0}
          onClick={() => onMover(categoria, -1)}
        >
          <IconeSeta direcao="cima" />
        </button>
        <button
          type="button"
          aria-label={`Descer ${categoria.nome}`}
          disabled={ocupado || posicao === total - 1}
          onClick={() => onMover(categoria, 1)}
        >
          <IconeSeta direcao="baixo" />
        </button>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={categoria.ativa}
        aria-label={`${categoria.nome} ligada`}
        className="categoria-linha__chave"
        disabled={ocupado}
        onClick={() => onLigar(categoria)}
      >
        <span aria-hidden="true" />
      </button>
    </li>
  )
}

// Tela Categorias da equipe (RF38): ligar, desligar e mudar a ordem da vitrine.
// Não recebe propriedades.
// Devolve a página.
export default function ListaCategorias() {
  const [carga, setCarga] = useState({ pronta: false, categorias: [], erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  // Busca as categorias ao abrir e depois de cada mudança.
  useEffect(() => {
    let viva = true

    listarCategorias().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [tentativa])

  // Roda uma mudança no banco e recarrega a lista.
  // Recebe a função que devolve { erro }.
  // Não devolve valor.
  async function mudar(acao) {
    setOcupado(true)
    setErro('')
    const resposta = await acao()
    setOcupado(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    // A vitrine e os formulários leem a lista nova na próxima vez que abrirem.
    esquecerCategoriasLigadas()
    setTentativa((atual) => atual + 1)
  }

  const ligadas = carga.categorias.filter((categoria) => categoria.ativa).length

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · CATEGORIAS</p>
          <h1>Categorias</h1>
          <p>{carga.pronta ? `${ligadas} de ${carga.categorias.length} ligadas · a ordem aqui é a ordem da vitrine` : 'Carregando…'}</p>
        </header>

        {erro ? <Alerta tipo="erro" titulo="Não deu certo">{erro}</Alerta> : null}

        {carga.erro ? (
          <Alerta tipo="erro" titulo="Não foi possível carregar as categorias">{carga.erro}</Alerta>
        ) : null}

        <ul className="categorias-lista" aria-busy={!carga.pronta || ocupado}>
          {carga.categorias.map((categoria, posicao) => (
            <LinhaCategoria
              key={categoria.id}
              categoria={categoria}
              posicao={posicao}
              total={carga.categorias.length}
              ocupado={ocupado}
              onMover={(item, direcao) => mudar(() => moverCategoria(item.id, direcao))}
              onLigar={(item) => mudar(() => ligarCategoria(item.id, !item.ativa))}
            />
          ))}
        </ul>

        <p className="equipe__nota">
          Desligar não apaga nada: os anúncios voltam para a vitrine quando a categoria for ligada de novo.
          Para criar uma categoria nova, fale com quem cuida do app, porque ela precisa de ícone e cor próprios.
        </p>
      </main>
    </CascaPagina>
  )
}
