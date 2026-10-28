import { useEffect, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeBusca } from '../../components/Icones.jsx'
import { listarContas, reativarConta, removerFotoDaConta, suspenderConta } from '../../services/usuarios.js'
import { FILTROS_DE_CONTA } from '../../utils/contas.js'
import CartaoConta from './CartaoConta.jsx'
import './Equipe.css'

// Tela Usuários da equipe (RF37): buscar por nome ou telefone, filtrar,
// avisar pelo WhatsApp do ISAC, suspender e reativar.
// Não recebe propriedades.
// Devolve a página.
export default function ListaUsuarios() {
  const [busca, setBusca] = useState('')
  const [buscaFeita, setBuscaFeita] = useState('')
  const [filtro, setFiltro] = useState('todas')
  const [carga, setCarga] = useState({ chave: null, contas: [], erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [folha, setFolha] = useState('')
  const [trabalhando, setTrabalhando] = useState('')
  const [erro, setErro] = useState({ id: '', texto: '' })
  const [aviso, setAviso] = useState('')

  // Espera a pessoa parar de digitar (400 ms) antes de buscar.
  useEffect(() => {
    const relogio = window.setTimeout(() => setBuscaFeita(busca), 400)
    return () => window.clearTimeout(relogio)
  }, [busca])

  const chave = `${buscaFeita}|${filtro}|${tentativa}`

  // Busca as contas quando a busca, o filtro ou a tentativa mudam.
  useEffect(() => {
    let viva = true

    listarContas({ busca: buscaFeita, filtro }).then((resultado) => {
      if (viva) {
        setCarga({ chave, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [buscaFeita, filtro, chave])

  const carregando = carga.chave !== chave

  // Roda uma ação da equipe numa conta e recarrega a lista.
  // Recebe a conta, a ação (função que devolve { erro }) e o texto de sucesso.
  // Não devolve valor.
  async function agir(conta, acao, sucesso) {
    setTrabalhando(conta.id)
    setErro({ id: '', texto: '' })
    const resposta = await acao()
    setTrabalhando('')

    if (resposta.erro) {
      setErro({ id: conta.id, texto: resposta.erro })
      return
    }

    setFolha('')
    setAviso(sucesso)
    setTentativa((atual) => atual + 1)
  }

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · USUÁRIOS</p>
          <h1>Usuários</h1>
          <p>{carregando ? 'Carregando…' : carga.contas.length === 1 ? '1 conta' : `${carga.contas.length} contas`} (as 50 mais novas que combinam)</p>
        </header>

        <div className="equipe__busca">
          <IconeBusca />
          <input
            id="busca-contas"
            type="search"
            aria-label="Buscar por nome ou telefone"
            value={busca}
            placeholder="Buscar por nome ou telefone"
            maxLength={40}
            onChange={(evento) => setBusca(evento.target.value)}
          />
        </div>

        <div className="equipe__filtros" role="group" aria-label="Filtrar contas">
          {FILTROS_DE_CONTA.map((item) => (
            <button
              key={item.id}
              type="button"
              className={filtro === item.id ? 'equipe__filtro equipe__filtro--ativo' : 'equipe__filtro'}
              aria-pressed={filtro === item.id}
              onClick={() => setFiltro(item.id)}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        {aviso ? <Alerta tipo="informacao" titulo="Feito">{aviso}</Alerta> : null}

        {!carregando && carga.erro ? (
          <Alerta tipo="erro" titulo="Não foi possível carregar as contas">{carga.erro}</Alerta>
        ) : null}

        {!carregando && !carga.erro && carga.contas.length === 0 ? (
          <div className="equipe__vazio">
            <h2>Nenhuma conta encontrada</h2>
            <p>Tente outro nome, outro telefone ou outro filtro.</p>
          </div>
        ) : null}

        <ul className="fila" aria-busy={carregando}>
          {carga.contas.map((conta) => (
            <CartaoConta
              key={conta.id}
              conta={conta}
              folhaAberta={folha === conta.id}
              enviando={trabalhando === conta.id}
              erroServidor={erro.id === conta.id ? erro.texto : ''}
              onAbrirSuspender={() => {
                setFolha(conta.id)
                setErro({ id: '', texto: '' })
                setAviso('')
              }}
              onSuspender={({ dias, motivo }) => agir(
                conta,
                () => suspenderConta({ perfilId: conta.id, dias, motivo }),
                `A conta de ${conta.nome} foi suspensa. A pessoa vai ver o motivo ao tentar publicar.`,
              )}
              onReativar={() => agir(conta, () => reativarConta(conta.id), `A conta de ${conta.nome} pode publicar de novo.`)}
              onRemoverFoto={() => agir(conta, () => removerFotoDaConta(conta.id, conta.foto), `A foto de ${conta.nome} foi removida (D23).`)}
              onCancelar={() => setFolha('')}
            />
          ))}
        </ul>
      </main>
    </CascaPagina>
  )
}
