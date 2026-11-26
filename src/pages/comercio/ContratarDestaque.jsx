import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeVoltar } from '../../components/Icones.jsx'
import { contratarDestaque, listarMeusAnunciosNoAr } from '../../services/comercio.js'
import { AVISO_SEM_GARANTIA, buscarPlano, emReais } from '../../utils/comercio.js'
import DestaqueContratado from './DestaqueContratado.jsx'
import { EscolhaDoAnuncio, EscolhaDoPlano, PreviaEmDestaque } from './EscolhasDoDestaque.jsx'
import PixDeTeste from './PixDeTeste.jsx'
import './Comercio.css'
import './Motion.css'

// Tela "Contratar destaque" (RF25 e RF26): escolher o anúncio e o plano, ver a prévia e o resumo,
// o Pix SIMULADO e aceitar o Termo. Depois de "pagar", mostra "Em análise".
// No computador: passos à esquerda, prévia e resumo presos à direita.
// Não recebe propriedades (?anuncio=ID e ?plano=Semanal já deixam a escolha marcada).
// Devolve a página.
export default function ContratarDestaque() {
  const [parametros] = useSearchParams()
  const [carga, setCarga] = useState({ pronta: false, anuncios: [], erro: '' })
  const [anuncioId, setAnuncioId] = useState(parametros.get('anuncio') || '')
  // Só aceita um plano que existe; qualquer outro texto no endereço vira "Mensal".
  const [planoId, setPlanoId] = useState(buscarPlano(parametros.get('plano'))?.id || 'Mensal')
  const [aceitou, setAceitou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [contrato, setContrato] = useState(null)

  // Busca os anúncios no ar da pessoa (só eles podem ganhar destaque).
  useEffect(() => {
    let viva = true

    listarMeusAnunciosNoAr().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [])

  const plano = buscarPlano(planoId)
  const anuncio = carga.anuncios.find((item) => item.id === anuncioId) || null

  // "Pagar" (simulado): registra o destaque, que vai para a análise da equipe.
  // Não recebe argumentos.
  // Não devolve valor.
  async function pagar() {
    if (!anuncio) {
      setErro('Escolha o anúncio.')
      return
    }

    setEnviando(true)
    setErro('')
    const resposta = await contratarDestaque({ anuncioId: anuncio.id, plano: planoId, aceitou })
    setEnviando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setContrato({ ...resposta.contrato, titulo: anuncio.titulo, criadoEm: new Date().toISOString() })
  }

  if (contrato) {
    return (
      <CascaPagina>
        <main className="negocio negocio--estreito">
          <DestaqueContratado contrato={contrato} />
        </main>
      </CascaPagina>
    )
  }

  return (
    <CascaPagina>
      <main className="negocio">
        <Link className="negocio__voltar" to="/negocio">
          <IconeVoltar />
          Meu negócio
        </Link>
        <header className="faixa">
          <p className="heroi__olho">ÁREA DO COMÉRCIO</p>
          <h1>Contratar destaque</h1>
          <span className="pix__selo-teste pix__selo-teste--faixa">Ambiente de teste · nenhum valor é cobrado</span>
        </header>

        {carga.erro ? <Alerta tipo="erro" titulo="Não foi possível carregar">{carga.erro}</Alerta> : null}

        {carga.pronta && !carga.erro && carga.anuncios.length === 0 ? (
          <Alerta tipo="atencao" titulo="Nenhum anúncio no ar">
            O destaque vale para anúncios aprovados. Publique um anúncio e espere a equipe do ISAC aprovar.
          </Alerta>
        ) : null}

        {carga.anuncios.length > 0 ? (
          <div className="contratar">
            <div className="contratar__passos">
              <EscolhaDoAnuncio anuncios={carga.anuncios} escolhido={anuncioId} aoEscolher={setAnuncioId} />
              <EscolhaDoPlano escolhido={planoId} aoEscolher={setPlanoId} />
              <section className="passo" aria-labelledby="titulo-pix">
                <h2 id="titulo-pix"><span className="passo__numero">3</span> Pix (simulado)</h2>
                <PixDeTeste plano={plano} />
              </section>
            </div>

            <aside className="contratar__resumo" aria-labelledby="titulo-resumo">
              <h2 id="titulo-resumo">Resumo</h2>
              <PreviaEmDestaque anuncio={anuncio} />
              <dl className="destaque-resumo">
                <div><dt>Plano</dt><dd>{plano.id}</dd></div>
                <div><dt>Período</dt><dd>{plano.dias} dias, depois da aprovação</dd></div>
                <div><dt>Valor</dt><dd>{emReais(plano.valor)}</dd></div>
              </dl>

              <label className="negocio__aceite">
                <input type="checkbox" checked={aceitou} onChange={(evento) => setAceitou(evento.target.checked)} />
                <span>
                  Li e aceito o <Link to="/termo-destaque" target="_blank" rel="noopener noreferrer">Termo de Destaque</Link> e a <Link to="/privacidade" target="_blank" rel="noopener noreferrer">Política de privacidade</Link>.{' '}
                  {AVISO_SEM_GARANTIA}
                </span>
              </label>

              {erro ? <p className="negocio__erro" role="alert">{erro}</p> : null}

              <Botao tipo="destaque" onClick={pagar} desabilitado={!aceitou || !anuncio || enviando}>
                {enviando ? 'Enviando…' : `Pagar ${emReais(plano.valor)} (simulado)`}
              </Botao>
            </aside>
          </div>
        ) : null}
      </main>
    </CascaPagina>
  )
}
