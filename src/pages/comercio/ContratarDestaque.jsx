import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeVoltar } from '../../components/Icones.jsx'
import { contratarDestaque, listarMeusAnunciosNoAr } from '../../services/comercio.js'
import {
  AVISO_SEM_GARANTIA,
  buscarPlano,
  codigoPixDeTeste,
  emReais,
  PLANOS_DE_DESTAQUE,
} from '../../utils/comercio.js'
import { BotaoComprovante } from './Comprovante.jsx'
import './Comercio.css'

// Um "QR code" de enfeite, desenhado com quadradinhos. NÃO é um QR de verdade
// (não dá para pagar com ele): é só a imagem da demonstração, com o selo de teste por cima.
// Não recebe propriedades.
// Devolve o desenho.
function QrDeTeste() {
  const quadrados = []

  for (let linha = 0; linha < 21; linha += 1) {
    for (let coluna = 0; coluna < 21; coluna += 1) {
      const canto = (linha < 7 && coluna < 7) || (linha < 7 && coluna > 13) || (linha > 13 && coluna < 7)
      const borda = canto && (linha % 6 === 0 || coluna % 6 === 0 || coluna === 14 || coluna === 20 || linha === 14 || linha === 20)
      const miolo = canto && linha % 7 >= 2 && linha % 7 <= 4 && coluna % 7 >= 2 && coluna % 7 <= 4
      const resto = !canto && (linha * 7 + coluna * 3 + linha * coluna) % 5 < 2

      if (borda || miolo || resto) {
        quadrados.push(<rect key={`${linha}-${coluna}`} x={coluna} y={linha} width="1" height="1" />)
      }
    }
  }

  return (
    <div className="pix__qr">
      <svg viewBox="0 0 21 21" aria-hidden="true">{quadrados}</svg>
      <span className="pix__selo-teste">Ambiente de teste</span>
    </div>
  )
}

// Tela "Contratar destaque" (RF25 e RF26): escolher o anúncio e o plano, ver o resumo,
// o Pix SIMULADO e aceitar o Termo. Depois de "pagar", mostra "Em análise".
// Não recebe propriedades (?anuncio=ID escolhe o anúncio, usado no "Renovar").
// Devolve a página.
export default function ContratarDestaque() {
  const [parametros] = useSearchParams()
  const [carga, setCarga] = useState({ pronta: false, anuncios: [], erro: '' })
  const [anuncioId, setAnuncioId] = useState(parametros.get('anuncio') || '')
  const [planoId, setPlanoId] = useState('Mensal')
  const [aceitou, setAceitou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [copiado, setCopiado] = useState('')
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

  // Copia o código Pix de TESTE.
  // Não recebe argumentos.
  // Não devolve valor.
  async function copiarCodigo() {
    try {
      await navigator.clipboard.writeText(codigoPixDeTeste(plano))
      setCopiado('Código de teste copiado. Ele não paga nada.')
    } catch {
      setCopiado('Não foi possível copiar.')
    }
  }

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
        <main className="negocio">
          <section className="negocio__fim" role="status">
            <span className="destaque-item__selo destaque-item__selo--pendente">Em análise</span>
            <h1>Destaque contratado!</h1>
            <p>
              A equipe do ISAC vai conferir o anúncio <strong>{contrato.titulo}</strong>. Aprovado, ele fica {contrato.dias} dias
              no carrossel "Em destaque". Você acompanha em Meu negócio.
            </p>
            <p className="negocio__aviso">Pagamento simulado (ambiente de teste): nenhum valor foi cobrado.</p>
            <div className="destaque-item__acoes">
              <BotaoComprovante
                destaque={{ codigo_comprovante: contrato.codigo, plano: contrato.plano, valor: contrato.valor, criado_em: contrato.criadoEm }}
                titulo={contrato.titulo}
              />
              <Link className="botao botao--destaque" to="/negocio">Ver meus destaques</Link>
            </div>
          </section>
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
        <header className="negocio__cabeca">
          <p className="negocio__olho">ÁREA DO COMÉRCIO</p>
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
          <>
            <section className="negocio__bloco">
              <label className="negocio__rotulo" htmlFor="anuncio-destaque">1. Qual anúncio?</label>
              <select id="anuncio-destaque" className="negocio__campo" value={anuncioId} onChange={(evento) => setAnuncioId(evento.target.value)}>
                <option value="">Escolha o anúncio</option>
                {carga.anuncios.map((item) => (
                  <option key={item.id} value={item.id}>{item.titulo}</option>
                ))}
              </select>
            </section>

            <fieldset className="negocio__bloco negocio__planos-escolha">
              <legend className="negocio__rotulo">2. Qual plano?</legend>
              {PLANOS_DE_DESTAQUE.map((item) => (
                <label key={item.id} className={planoId === item.id ? 'plano-opcao plano-opcao--marcado' : 'plano-opcao'}>
                  <input type="radio" name="plano" checked={planoId === item.id} onChange={() => setPlanoId(item.id)} />
                  <span>
                    <strong>{item.id} · {emReais(item.valor)}</strong>
                    <span>{item.resumo}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            <section className="negocio__bloco resumo" aria-labelledby="titulo-resumo">
              <h2 id="titulo-resumo" className="negocio__rotulo">3. Resumo</h2>
              <dl>
                <div><dt>Anúncio</dt><dd>{anuncio?.titulo || '—'}</dd></div>
                <div><dt>Plano</dt><dd>{plano.id}</dd></div>
                <div><dt>Período</dt><dd>{plano.dias} dias, depois da aprovação</dd></div>
                <div><dt>Valor</dt><dd>{emReais(plano.valor)}</dd></div>
              </dl>
            </section>

            <section className="negocio__bloco pix" aria-labelledby="titulo-pix">
              <h2 id="titulo-pix" className="negocio__rotulo">4. Pix (simulado)</h2>
              <QrDeTeste />
              <Botao tipo="secundario" onClick={copiarCodigo}>Copiar código</Botao>
              {copiado ? <p role="status">{copiado}</p> : null}
            </section>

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
          </>
        ) : null}
      </main>
    </CascaPagina>
  )
}
