import { useState } from 'react'
import { Link } from 'react-router-dom'
import Botao from '../../components/Botao.jsx'
import { lerHistorico, limparHistorico } from '../../utils/historicoLocal.js'

// Escreve a data como "26/10".
// Recebe a data em texto (ISO).
// Devolve o texto curto.
function dia(dataIso) {
  return new Date(dataIso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

// Uma lista do histórico (vistos ou contatos).
// Recebe o título, a lista e o texto de quando está vazia.
// Devolve o bloco.
function ListaDoHistorico({ titulo, itens, vazio }) {
  return (
    <section className="perfil-bloco" aria-label={titulo}>
      <h2>{titulo}</h2>
      {itens.length === 0 ? <p className="perfil-bloco__vazio">{vazio}</p> : null}
      <ul className="perfil-lista">
        {itens.map((item) => (
          <li key={item.id}>
            <Link className="perfil-lista__item" to={`/anuncio/${item.id}`}>
              <span className="perfil-lista__texto">
                <strong>{item.titulo || 'Anúncio'}</strong>
                <span>{item.bairro ? `${item.bairro} · ` : ''}{dia(item.quando)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// Aba "Vistos e contatos": guardados só neste aparelho, e a pessoa pode limpar.
// Não recebe propriedades.
// Devolve as duas listas e o botão de limpar.
export default function AbaHistorico() {
  const [versao, setVersao] = useState(0)
  const contatos = lerHistorico('contatos')
  const vistos = lerHistorico('vistos')

  return (
    <div key={versao} className="perfil-abas-coluna">
      <p className="perfil-nota">Este histórico fica só neste aparelho. Ninguém da equipe vê.</p>
      <ListaDoHistorico titulo="Você chamou no WhatsApp" itens={contatos} vazio="Quando você tocar em “Chamar no WhatsApp”, o anúncio aparece aqui." />
      <ListaDoHistorico titulo="Vistos recentemente" itens={vistos} vazio="Os anúncios que você abrir aparecem aqui." />
      {contatos.length || vistos.length ? (
        <Botao
          tipo="perigo-contorno"
          onClick={() => {
            limparHistorico()
            setVersao((atual) => atual + 1)
          }}
        >
          Limpar histórico deste aparelho
        </Botao>
      ) : null}
    </div>
  )
}
