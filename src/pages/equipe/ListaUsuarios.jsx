import { useEffect, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Avatar from '../../components/Avatar.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeBusca } from '../../components/Icones.jsx'
import { listarContas, reativarConta, removerFotoDaConta, suspenderConta } from '../../services/usuarios.js'
import { FILTROS_DE_CONTA, linkDoAviso, textoDaSuspensao } from '../../utils/contas.js'
import { mascararWhatsapp } from '../../utils/rascunhoAnuncio.js'
import FolhaSuspensao from './FolhaSuspensao.jsx'
import './Equipe.css'

const NOMES_DOS_PAPEIS = { morador: 'Morador', comercio: 'Comércio', moderador: 'Equipe ISAC' }

// Escreve "desde out/2026".
// Recebe a data em texto (ISO).
// Devolve o texto.
function desde(dataIso) {
  return new Date(dataIso).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace(' de ', '/').replace('.', '')
}

// O card de uma conta: dados, situação e as ações da equipe.
// Recebe a conta, se a folha está aberta, se está salvando, o erro e as ações.
// Devolve o item da lista.
function CartaoConta({ conta, folhaAberta, enviando, erroServidor, onAbrirSuspender, onSuspender, onReativar, onRemoverFoto, onCancelar }) {
  const aviso = linkDoAviso(conta.telefone, conta.nome)
  const daEquipe = conta.papel === 'moderador'

  return (
    <li className={conta.suspensa ? 'conta conta--suspensa' : 'conta'}>
      <div className="fila__topo">
        <span className={`conta__papel conta__papel--${conta.papel}`}>{NOMES_DOS_PAPEIS[conta.papel] || conta.papel}</span>
        <span className="fila__tempo">desde {desde(conta.desde)}</span>
      </div>
      <div className="conta__quem">
        <Avatar nome={conta.nome} foto={conta.foto} className="conta__avatar" />
        <h2 className="fila__titulo">
          {conta.nome}
          {conta.verificado ? <span className="conta__verificado"> · Verificado</span> : null}
        </h2>
      </div>
      <p className="fila__linha">
        {conta.bairro || 'Sem bairro'} · {mascararWhatsapp(conta.telefone) || 'sem telefone'} · {conta.anuncios === 1 ? '1 anúncio' : `${conta.anuncios} anúncios`}
      </p>

      {conta.suspensa ? (
        <p className="fila__aviso fila__aviso--golpe">
          <span>
            <strong>Suspensa {textoDaSuspensao(conta.suspensoAte)}.</strong> {conta.motivoSuspensao}
          </span>
        </p>
      ) : null}

      {folhaAberta ? (
        <FolhaSuspensao
          nome={conta.nome}
          enviando={enviando}
          erroServidor={erroServidor}
          onConfirmar={onSuspender}
          onCancelar={onCancelar}
        />
      ) : (
        <div className="analise__decisoes">
          {aviso ? (
            <a className="botao botao--secundario" href={aviso} target="_blank" rel="noopener noreferrer">
              Avisar no WhatsApp
            </a>
          ) : null}
          {conta.foto ? (
            <Botao tipo="perigo-contorno" onClick={onRemoverFoto} desabilitado={enviando}>Remover foto</Botao>
          ) : null}
          {daEquipe ? null : conta.suspensa ? (
            <Botao tipo="destaque" onClick={onReativar} desabilitado={enviando}>{enviando ? 'Salvando…' : 'Reativar conta'}</Botao>
          ) : (
            <Botao tipo="perigo-contorno" onClick={onAbrirSuspender} desabilitado={enviando}>Suspender</Botao>
          )}
        </div>
      )}

      {!folhaAberta && erroServidor ? (
        <Alerta tipo="erro" titulo="Não deu certo">{erroServidor}</Alerta>
      ) : null}
    </li>
  )
}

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
