import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import BotaoVoltar from '../../components/BotaoVoltar.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeAviso } from '../../components/Icones.jsx'
import { descartarConvite, listarFilaDeConvites, marcarConviteEnviado, registrarSair } from '../../services/convites.js'
import {
  agruparFila,
  linkDoConvite,
  linkWhatsAppDoConvite,
  mensagemDoConvite,
  textoDoPrazo,
} from '../../utils/convites.js'
import { mascararWhatsapp } from '../../utils/rascunhoAnuncio.js'
import './Equipe.css'

// Monta a mensagem e o link do WhatsApp de um grupo da fila.
// Recebe o grupo e o código do convite.
// Devolve { mensagem, whatsapp }. whatsapp fica vazio quando não há telefone.
function mensagemDoGrupo(grupo, codigo) {
  const link = linkDoConvite(window.location.origin, codigo)
  const mensagem = mensagemDoConvite({
    nome: grupo.nome,
    quantidade: grupo.itens.length,
    titulo: grupo.itens[0]?.titulo,
    link,
  })
  return { mensagem, whatsapp: linkWhatsAppDoConvite(grupo.telefone, mensagem) }
}

// O selo do andamento do convite (cores do semáforo, D18).
// Recebe o grupo.
// Devolve { texto, classe }.
function andamento(grupo) {
  if (grupo.status === 'convidado') {
    return { texto: `Convidado · ${textoDoPrazo(grupo.expiraEm)}`, classe: 'pendente' }
  }

  if (grupo.bloqueio === 'ja_convidado') {
    return { texto: 'Já recebeu um convite antes', classe: 'encerrado' }
  }

  return { texto: 'Pronto para convidar', classe: 'ativo' }
}

// Um card da fila: a pessoa, os anúncios dela e as ações.
// Recebe o grupo, se está salvando, o erro, a mensagem já montada (depois de Convidar) e as ações.
// Devolve o item da lista.
function GrupoDaFila({ grupo, ocupado, erro, pronta, onConvidar, onDescartar, onCopiar }) {
  const selo = andamento(grupo)
  const podeConvidar = grupo.status === 'rascunho' && !grupo.bloqueio

  return (
    <li className={`convite convite--${selo.classe}`}>
      <div className="fila__topo">
        <span className={`convite__selo convite__selo--${selo.classe}`}>{selo.texto}</span>
        <span className="fila__tempo">{grupo.itens.length === 1 ? '1 anúncio' : `${grupo.itens.length} anúncios`}</span>
      </div>
      <h2 className="fila__titulo">{grupo.nome || 'Sem nome no grupo'}</h2>
      <p className="fila__linha">{grupo.telefone ? mascararWhatsapp(grupo.telefone) : 'Sem telefone: mande a mensagem no grupo'}</p>
      <ul className="convite__anuncios">
        {grupo.itens.map((item) => (
          <li key={item.id}>
            {item.titulo}
            {item.alerta ? (
              <span className="convite__alerta">
                <IconeAviso /> {item.alerta}
              </span>
            ) : null}
          </li>
        ))}
      </ul>

      {pronta ? (
        <div className="convite__pronta" role="status">
          <p><strong>Convite marcado como mandado.</strong> Agora envie a mensagem:</p>
          <div className="analise__decisoes">
            {pronta.whatsapp ? (
              <a className="botao botao--destaque" href={pronta.whatsapp} target="_blank" rel="noopener noreferrer">Abrir o WhatsApp</a>
            ) : null}
            <Botao tipo="secundario" onClick={() => onCopiar(pronta.mensagem)}>Copiar a mensagem</Botao>
          </div>
        </div>
      ) : (
        <div className="analise__decisoes">
          {podeConvidar ? (
            <Botao tipo="destaque" onClick={onConvidar} desabilitado={ocupado}>{ocupado ? 'Salvando…' : 'Convidar'}</Botao>
          ) : null}
          {grupo.status === 'convidado' ? (
            <Botao tipo="secundario" onClick={onConvidar} desabilitado={ocupado}>Mensagem de novo</Botao>
          ) : null}
          {grupo.status === 'rascunho' ? (
            <Botao tipo="perigo-contorno" onClick={onDescartar} desabilitado={ocupado}>Descartar</Botao>
          ) : null}
        </div>
      )}

      {erro ? <Alerta tipo="erro" titulo="Não deu certo">{erro}</Alerta> : null}
    </li>
  )
}

// Fila de convites da equipe (D15): quem já foi importado do grupo, esperando o convite
// ou a resposta. "Convidar" marca no banco e abre o WhatsApp do ISAC com a mensagem pronta.
// Não recebe propriedades.
// Devolve a página.
export default function FilaConvites() {
  const local = useLocation()
  const [carga, setCarga] = useState({ pronta: false, grupos: [], erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [ocupado, setOcupado] = useState('')
  const [erro, setErro] = useState({ chave: '', texto: '' })
  const [prontas, setProntas] = useState({}) // chave do grupo → { mensagem, whatsapp }
  const [aviso, setAviso] = useState(local.state?.aviso || '')
  const [telefoneSair, setTelefoneSair] = useState('')
  const [erroSair, setErroSair] = useState('')

  // Busca a fila ao abrir e depois de cada mudança.
  useEffect(() => {
    let viva = true

    listarFilaDeConvites().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, grupos: agruparFila(resultado.convites), erro: resultado.erro })
      }
    })

    return () => {
      viva = false
    }
  }, [tentativa])

  // "Convidar": marca no banco (um convite por pessoa) e mostra o botão do WhatsApp.
  // Para quem já foi convidado, só monta a mensagem de novo (com o mesmo link).
  // Recebe o grupo.
  // Não devolve valor.
  async function convidar(grupo) {
    setErro({ chave: '', texto: '' })

    if (grupo.status === 'convidado') {
      setProntas((atuais) => ({ ...atuais, [grupo.chave]: mensagemDoGrupo(grupo, grupo.codigo) }))
      return
    }

    setOcupado(grupo.chave)
    const resposta = await marcarConviteEnviado(grupo.idParaConvidar)
    setOcupado('')

    if (resposta.erro) {
      setErro({ chave: grupo.chave, texto: resposta.erro })
      return
    }

    setProntas((atuais) => ({ ...atuais, [grupo.chave]: mensagemDoGrupo(grupo, resposta.codigo) }))
    // Recarrega a fila: o selo muda para "Convidado · vence em 7 dias".
    setTentativa((atual) => atual + 1)
  }

  // Descarta os rascunhos de uma pessoa (apaga nome, telefone e texto).
  // Recebe o grupo.
  // Não devolve valor.
  async function descartar(grupo) {
    setOcupado(grupo.chave)
    setErro({ chave: '', texto: '' })

    for (const item of grupo.itens) {
      const resposta = await descartarConvite(item.id)

      if (resposta.erro) {
        setOcupado('')
        setErro({ chave: grupo.chave, texto: resposta.erro })
        return
      }
    }

    setOcupado('')
    setAviso('Rascunhos descartados. Os dados da pessoa foram apagados.')
    setTentativa((atual) => atual + 1)
  }

  // Copia a mensagem (para colar no grupo, quando não há telefone).
  // Recebe o texto.
  // Não devolve valor.
  async function copiar(mensagem) {
    try {
      await navigator.clipboard.writeText(mensagem)
      setAviso('Mensagem copiada.')
    } catch {
      setAviso('Não foi possível copiar. Selecione o texto e copie à mão.')
    }
  }

  // A pessoa respondeu SAIR: nunca mais recebe convite.
  // Recebe o envio do formulário.
  // Não devolve valor.
  async function aoRegistrarSair(evento) {
    evento.preventDefault()
    setErroSair('')
    const resposta = await registrarSair(telefoneSair)

    if (resposta.erro) {
      setErroSair(resposta.erro)
      return
    }

    setTelefoneSair('')
    setAviso('Pronto: esse número não recebe mais convites, e os convites abertos dele foram apagados.')
    setTentativa((atual) => atual + 1)
  }

  const prontosParaConvidar = carga.grupos.filter((grupo) => grupo.status === 'rascunho' && !grupo.bloqueio).length

  return (
    <CascaPagina>
      <main className="equipe">
        <BotaoVoltar destino="/perfil" />
        <header className="equipe__cabeca">
          <p className="equipe__olho">EQUIPE ISAC · CONVITES</p>
          <h1>Convites</h1>
          <p>{carga.pronta ? `${carga.grupos.length} pessoa(s) na fila · ${prontosParaConvidar} pronta(s) para convidar` : 'Carregando…'}</p>
          <Link className="botao botao--destaque" to="/equipe/convites/importar">Importar o grupo</Link>
        </header>

        {aviso ? <Alerta tipo="informacao" titulo="Feito">{aviso}</Alerta> : null}

        {carga.erro ? <Alerta tipo="erro" titulo="Não foi possível carregar os convites">{carga.erro}</Alerta> : null}

        {carga.pronta && !carga.erro && carga.grupos.length === 0 ? (
          <div className="equipe__vazio">
            <h2>Nenhum convite na fila</h2>
            <p>Importe a conversa do grupo do bairro para achar os anúncios e convidar os donos.</p>
          </div>
        ) : null}

        <ul className="fila" aria-busy={!carga.pronta}>
          {carga.grupos.map((grupo) => (
            <GrupoDaFila
              key={grupo.chave}
              grupo={grupo}
              ocupado={ocupado === grupo.chave}
              erro={erro.chave === grupo.chave ? erro.texto : ''}
              pronta={prontas[grupo.chave]}
              onConvidar={() => convidar(grupo)}
              onDescartar={() => descartar(grupo)}
              onCopiar={copiar}
            />
          ))}
        </ul>

        <form className="folha" onSubmit={aoRegistrarSair} noValidate>
          <h2>Alguém respondeu SAIR?</h2>
          <p>Digite o número. Ele nunca mais recebe convite, e os convites abertos dele são apagados.</p>
          <div className="campo">
            <label htmlFor="telefone-sair">Telefone com DDD</label>
            <input
              id="telefone-sair"
              className="importar__campo"
              inputMode="tel"
              value={telefoneSair}
              maxLength={20}
              placeholder="(81) 9 9999-0000"
              onChange={(evento) => setTelefoneSair(evento.target.value)}
            />
          </div>
          {erroSair ? <p className="folha__erro" role="alert">{erroSair}</p> : null}
          <div className="folha__acoes">
            <Botao tipo="secundario" type="submit" desabilitado={telefoneSair.replace(/\D/g, '').length < 10}>Registrar SAIR</Botao>
          </div>
        </form>
      </main>
    </CascaPagina>
  )
}
