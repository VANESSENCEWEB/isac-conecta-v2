import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeVerificado, IconeVoltar } from '../../components/Icones.jsx'
import { useSessao } from '../../hooks/useSessao.js'
import { buscarMeuPedidoDeSelo, pedirSelo } from '../../services/comercio.js'
import { dataCurta, erroDoPedidoDeSelo } from '../../utils/comercio.js'
import VantagensDoSelo from './VantagensDoSelo.jsx'
import './Comercio.css'
import './Motion.css'

// Tela do selo "Verificado" (RF28 e RF29): pedir e acompanhar.
// O selo quer dizer "o ISAC conhece quem anuncia" (RN07). Não garante o produto.
// Aprovado, a conta vira "comércio" e pode contratar destaque.
// Não recebe propriedades.
// Devolve a página.
export default function PedirSelo() {
  const { papel } = useSessao()
  const [carga, setCarga] = useState({ pronta: false, pedido: null, erro: '' })
  const [tentativa, setTentativa] = useState(0)
  const [formulario, setFormulario] = useState({ nome: '', endereco: '', instagram: '' })
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroServidor, setErroServidor] = useState('')
  const [pedirDeNovo, setPedirDeNovo] = useState(false)

  // Busca o último pedido ao abrir e depois de enviar.
  useEffect(() => {
    let viva = true

    buscarMeuPedidoDeSelo().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [tentativa])

  const erro = tentou ? erroDoPedidoDeSelo(formulario) : null
  const pedido = carga.pedido
  const mostrarFormulario = carga.pronta && (!pedido || (pedido.status === 'recusado' && pedirDeNovo))

  // Muda um campo do formulário.
  // Recebe o nome do campo e o valor.
  // Não devolve valor.
  function mudar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  // Envia o pedido.
  // Recebe o envio do formulário.
  // Não devolve valor.
  async function aoEnviar(evento) {
    evento.preventDefault()
    setTentou(true)

    if (erroDoPedidoDeSelo(formulario)) {
      return
    }

    setEnviando(true)
    setErroServidor('')
    const resposta = await pedirSelo(formulario)
    setEnviando(false)

    if (resposta.erro) {
      setErroServidor(resposta.erro)
      return
    }

    setPedirDeNovo(false)
    setTentativa((atual) => atual + 1)
  }

  return (
    <CascaPagina>
      <main className="negocio">
        <Link className="negocio__voltar" to={papel === 'comercio' ? '/negocio' : '/perfil'}>
          <IconeVoltar />
          {papel === 'comercio' ? 'Meu negócio' : 'Perfil'}
        </Link>
        <header className="faixa">
          <p className="heroi__olho">SELO VERIFICADO</p>
          <h1>Tenho um comércio</h1>
          <p>
            O selo "Verificado" mostra para a vizinhança que o ISAC conhece quem anuncia. Ele não garante o produto
            nem o serviço. Com o selo, você também pode contratar destaque.
          </p>
        </header>

        <div className="selo-grade">
          <div className="selo-grade__principal">
            {carga.erro ? <Alerta tipo="erro" titulo="Não foi possível carregar">{carga.erro}</Alerta> : null}

            {pedido?.status === 'aprovado' ? (
              <p className="negocio__selo negocio__selo--ok">
                <IconeVerificado />
                <span><strong>{pedido.nome_comercio}</strong> é verificado pelo ISAC desde {dataCurta(pedido.criado_em)}.</span>
              </p>
            ) : null}

            {pedido?.status === 'em_analise' ? (
              <Alerta tipo="informacao" titulo="Pedido em análise">
                Recebemos o pedido de <strong>{pedido.nome_comercio}</strong> em {dataCurta(pedido.criado_em)}. A equipe do ISAC
                confere o endereço{pedido.instagram ? ' e o Instagram' : ''} e responde por aqui.
              </Alerta>
            ) : null}

            {pedido?.status === 'recusado' && !pedirDeNovo ? (
              <Alerta tipo="erro" titulo="Pedido não aprovado">
                {pedido.motivo ? `Motivo: ${pedido.motivo} ` : ''}
                Você pode corrigir e pedir de novo.
                <span className="negocio__acoes-alerta">
                  <Botao tipo="secundario" onClick={() => setPedirDeNovo(true)}>Pedir de novo</Botao>
                </span>
              </Alerta>
            ) : null}

            {mostrarFormulario ? (
              <form className="negocio__bloco negocio__formulario" onSubmit={aoEnviar} noValidate>
                <div className="campo">
                  <label htmlFor="selo-nome">Nome do comércio</label>
                  <input id="selo-nome" className="negocio__campo" value={formulario.nome} maxLength={80} onChange={(evento) => mudar('nome', evento.target.value)} />
                  {erro?.campo === 'nome' ? <p className="negocio__erro">{erro.texto}</p> : null}
                </div>
                <div className="campo">
                  <label htmlFor="selo-endereco">Endereço do ponto</label>
                  <input id="selo-endereco" className="negocio__campo" value={formulario.endereco} maxLength={160} placeholder="Rua, número e bairro" onChange={(evento) => mudar('endereco', evento.target.value)} />
                  {erro?.campo === 'endereco' ? <p className="negocio__erro">{erro.texto}</p> : null}
                </div>
                <div className="campo">
                  <label htmlFor="selo-instagram">Instagram (opcional, ajuda a equipe a conferir)</label>
                  <input id="selo-instagram" className="negocio__campo" value={formulario.instagram} maxLength={31} placeholder="@seucomercio" onChange={(evento) => mudar('instagram', evento.target.value)} />
                  {erro?.campo === 'instagram' ? <p className="negocio__erro">{erro.texto}</p> : null}
                </div>
                {erroServidor ? <p className="negocio__erro" role="alert">{erroServidor}</p> : null}
                <Botao tipo="destaque" type="submit" desabilitado={enviando}>{enviando ? 'Enviando…' : 'Pedir o selo'}</Botao>
              </form>
            ) : null}
          </div>
          <VantagensDoSelo />
        </div>
      </main>
    </CascaPagina>
  )
}
