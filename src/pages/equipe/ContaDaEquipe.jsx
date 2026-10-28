import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import SeloStatus from '../../components/SeloStatus.jsx'
import {
  buscarContaParaEquipe,
  reativarConta,
  removerFotoDaConta,
  suspenderConta,
} from '../../services/usuarios.js'
import { tempoNaFila } from '../../utils/decisaoModeracao.js'
import CartaoConta from './CartaoConta.jsx'
import './Equipe.css'

// Página de uma conta para a equipe (/equipe/usuarios/:id): quem é, a situação,
// as ações (avisar, suspender, reativar, remover foto) e todos os anúncios dela.
// Abre pelo nome em Usuários, pelo "Quem publicou" da Análise e pelas Denúncias.
// Não recebe propriedades: o id vem da rota.
// Devolve a página.
export default function ContaDaEquipe() {
  const { id } = useParams()
  const [carga, setCarga] = useState({ id: null, conta: null, anuncios: [], erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [folhaAberta, setFolhaAberta] = useState(false)
  const [trabalhando, setTrabalhando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  // Busca a conta quando o id muda (ou depois de uma ação).
  useEffect(() => {
    let viva = true

    buscarContaParaEquipe(id).then((resultado) => {
      if (viva) {
        setCarga({ id, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [id, tentativa])

  const carregando = carga.id !== id
  const conta = carregando ? null : carga.conta

  // Roda uma ação da equipe e recarrega a página.
  // Recebe a ação (função que devolve { erro }) e o texto de sucesso.
  // Não devolve valor.
  async function agir(acao, sucesso) {
    setTrabalhando(true)
    setErro('')
    const resposta = await acao()
    setTrabalhando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setFolhaAberta(false)
    setAviso(sucesso)
    setTentativa((atual) => atual + 1)
  }

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/equipe/usuarios" />

        {carregando ? <p aria-busy="true">Carregando a conta…</p> : null}

        {!carregando && carga.erro ? <Alerta tipo="erro" titulo="Não foi possível carregar">{carga.erro}</Alerta> : null}

        {!carregando && !carga.erro && !conta ? (
          <div className="equipe__vazio">
            <h2>Conta não encontrada</h2>
            <p>Ela pode ter sido apagada.</p>
          </div>
        ) : null}

        {conta ? (
          <>
            <header className="equipe__cabeca">
              <p className="equipe__olho">EQUIPE ISAC · CONTA</p>
              <h1>{conta.nome}</h1>
            </header>

            {aviso ? <Alerta tipo="informacao" titulo="Feito">{aviso}</Alerta> : null}

            <ul className="fila">
              <CartaoConta
                conta={conta}
                comLink={false}
                folhaAberta={folhaAberta}
                enviando={trabalhando}
                erroServidor={erro}
                onAbrirSuspender={() => {
                  setFolhaAberta(true)
                  setErro('')
                  setAviso('')
                }}
                onSuspender={({ dias, motivo }) => agir(
                  () => suspenderConta({ perfilId: conta.id, dias, motivo }),
                  'Conta suspensa. A pessoa vai ver o motivo ao tentar publicar.',
                )}
                onReativar={() => agir(() => reativarConta(conta.id), 'A conta pode publicar de novo.')}
                onRemoverFoto={() => agir(() => removerFotoDaConta(conta.id, conta.foto), 'Foto removida (D23).')}
                onCancelar={() => setFolhaAberta(false)}
              />
            </ul>

            <section className="analise__bloco" aria-labelledby="titulo-anuncios-da-conta">
              <h2 id="titulo-anuncios-da-conta" className="analise__rotulo">
                Anúncios ({carga.anuncios.length})
              </h2>
              {carga.anuncios.length === 0 ? <p className="equipe__nota">Esta conta ainda não publicou nada.</p> : null}
              <ul className="conta-anuncios">
                {carga.anuncios.map((anuncio) => (
                  <li key={anuncio.id}>
                    <Link className="conta-anuncios__item" to={`/equipe/anuncio/${anuncio.id}`}>
                      <span className="conta-anuncios__texto">
                        <strong>{anuncio.titulo}</strong>
                        <span>{tempoNaFila(anuncio.criadoEm)}</span>
                      </span>
                      <SeloStatus status={anuncio.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        ) : null}
      </main>
    </CascaPagina>
  )
}
