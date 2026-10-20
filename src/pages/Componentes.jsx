import { useState } from 'react'
import Alerta from '../components/Alerta.jsx'
import Botao from '../components/Botao.jsx'
import ChipFiltro from '../components/ChipFiltro.jsx'
import ChipOrdenacao from '../components/ChipOrdenacao.jsx'
import SeloStatus from '../components/SeloStatus.jsx'
import './Componentes.css'

const TIPOS_DE_BOTAO = [
  ['primario', 'Primário'],
  ['destaque', 'Destaque'],
  ['secundario', 'Secundário'],
  ['link', 'Link'],
  ['perigo', 'Perigo'],
  ['perigo-contorno', 'Perigo com contorno'],
]

const STATUS = ['pendente', 'ajuste', 'ativo', 'recusado', 'encerrado']

const ORDENS = ['Recentes', 'Mais perto', 'Menor preço']

// Página só de desenvolvimento: mostra cada variação lado a lado.
// Não recebe propriedades.
// Devolve a lista de botões, selos, chips e alertas.
export default function Componentes() {
  const [ordemAtiva, setOrdemAtiva] = useState('Recentes')
  const [filtros, setFiltros] = useState(['Até 10 km', 'Gaibu'])
  const [ultimoClique, setUltimoClique] = useState('nenhum')

  // Guarda o nome do que foi clicado, para conferir se o botão responde.
  // Recebe um texto curto.
  // Não devolve valor.
  function registrarClique(texto) {
    setUltimoClique(texto)
  }

  // Tira um filtro da lista de exemplo.
  // Recebe o nome do filtro.
  // Não devolve valor: a lista na tela é atualizada.
  function removerFiltro(nome) {
    setFiltros((lista) => lista.filter((item) => item !== nome))
    registrarClique(`removeu ${nome}`)
  }

  return (
    <main className="pagina-componentes">
      <p className="pagina-componentes__olho">Etapa 1 · só para desenvolvimento</p>
      <h1>Componentes</h1>
      <p className="pagina-componentes__ultimo" role="status">
        Último clique: {ultimoClique}
      </p>

      <section>
        <h2>Botão</h2>
        {TIPOS_DE_BOTAO.map(([tipo, nome]) => (
          <div className="pagina-componentes__grupo" key={tipo}>
            <h3>{nome}</h3>
            <Botao tipo={tipo} icone onClick={() => registrarClique(`${nome} padrão`)}>
              {nome}
            </Botao>
            <Botao
              tipo={tipo}
              icone
              pressionado
              onClick={() => registrarClique(`${nome} pressionado`)}
            >
              Pressionado
            </Botao>
            <Botao
              tipo={tipo}
              icone
              desabilitado
              onClick={() => registrarClique(`${nome} desabilitado`)}
            >
              Desabilitado
            </Botao>
          </div>
        ))}
      </section>

      <section>
        <h2>Selo de status</h2>
        <div className="pagina-componentes__linha">
          {STATUS.map((status) => (
            <SeloStatus key={status} status={status} />
          ))}
        </div>
      </section>

      <section>
        <h2>Chip de ordenação</h2>
        <div className="pagina-componentes__linha">
          {ORDENS.map((ordem) => (
            <ChipOrdenacao
              key={ordem}
              ativo={ordem === ordemAtiva}
              onClick={() => {
                setOrdemAtiva(ordem)
                registrarClique(ordem)
              }}
            >
              {ordem}
            </ChipOrdenacao>
          ))}
        </div>
      </section>

      <section>
        <h2>Chip de filtro</h2>
        <div className="pagina-componentes__linha">
          {filtros.map((filtro) => (
            <ChipFiltro key={filtro} onRemover={() => removerFiltro(filtro)}>
              {filtro}
            </ChipFiltro>
          ))}
          <button
            className="pagina-componentes__limpar"
            type="button"
            onClick={() => {
              setFiltros([])
              registrarClique('limpar')
            }}
          >
            Limpar
          </button>
        </div>
        {filtros.length === 0 ? (
          <button
            className="pagina-componentes__limpar"
            type="button"
            onClick={() => setFiltros(['Até 10 km', 'Gaibu'])}
          >
            Mostrar de novo
          </button>
        ) : null}
      </section>

      <section>
        <h2>Alerta</h2>
        <Alerta tipo="informacao" titulo="Informação">
          Seu anúncio continua em análise. A equipe avisa por aqui.
        </Alerta>
        <Alerta tipo="atencao" titulo="Precisa de um ajuste">
          Complete o bairro do anúncio e envie de novo.
        </Alerta>
        <Alerta tipo="erro" titulo="Não foi possível publicar">
          Confira os campos e tente outra vez.
        </Alerta>
      </section>
    </main>
  )
}
