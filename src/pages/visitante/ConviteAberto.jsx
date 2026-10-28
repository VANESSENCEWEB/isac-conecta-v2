import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconePino } from '../../components/Icones.jsx'
import { useSessao } from '../../hooks/useSessao.js'
import { aceitarConvite, recusarConvite, verConvite } from '../../services/convites.js'
import { telaDoConvite, textoDoPrazo } from '../../utils/convites.js'
import { linkComVolta } from '../../utils/destinoSeguro.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { FotoDoConvite, TelaDoDono, TelaDoVisitante } from './ConviteAcompanhar.jsx'
import './ConviteAberto.css'

const AVISO_RESPONSABILIDADE =
  'Confirmo que este anúncio é meu e que sou responsável por ele, inclusive pela veracidade e pela legalidade da oferta. O ISAC só disponibiliza o espaço e não participa da negociação.'

// Um anúncio do convite, do jeito que vai para a análise do ISAC.
// Recebe o anúncio (título, categoria, preço, bairro, descrição).
// Devolve o card.
function AnuncioDoConvite({ anuncio }) {
  const preco = formatarPreco({ preco: anuncio.preco, tipoPreco: anuncio.tipo_preco })

  return (
    <li className="convite-aberto__anuncio convite-aberto__anuncio--com-foto">
      <FotoDoConvite anuncio={anuncio} />
      <div className="convite-aberto__info">
        <span className="convite-aberto__categoria">{anuncio.categoria}</span>
        <h2>{anuncio.titulo}</h2>
        <p className="convite-aberto__preco">
          {preco.principal}
          {preco.sufixo}
        </p>
        {anuncio.bairro ? (
          <p className="convite-aberto__bairro">
            <IconePino />
            {anuncio.bairro}
          </p>
        ) : null}
        {anuncio.descricao ? <p>{anuncio.descricao}</p> : null}
      </div>
    </li>
  )
}

// Página do convite (/convite/:codigo), aberta pelo link que o ISAC mandou no WhatsApp.
// ANTES de publicar ("aberto"), mostra os anúncios achados no grupo. A pessoa pode:
//   • Publicar (precisa entrar com o MESMO telefone que recebeu o convite);
//   • Não quero (sem precisar de conta): os dados são apagados e ela não recebe mais convites.
// DEPOIS de publicar, o mesmo link vira o acompanhamento (ConviteAcompanhar.jsx).
// O nome da pessoa só aparece depois que ela entra com o telefone certo.
// Nunca mostra o telefone completo nem o texto original (o banco não devolve).
// Não recebe propriedades.
// Devolve a página.
export default function ConviteAberto() {
  const { codigo } = useParams()
  const { contaReal, carregando, bairro: bairroDaConta } = useSessao()
  const [carga, setCarga] = useState({ codigo: null, convite: null, erro: '' })
  const [aceitou, setAceitou] = useState(false)
  const [bairro, setBairro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [fim, setFim] = useState('') // 'recusado' depois do "Não quero"
  const [versao, setVersao] = useState(0) // muda depois do "Publicar", para buscar o convite de novo
  const [confirmarRecusa, setConfirmarRecusa] = useState(false)

  // Busca o convite pelo código do link.
  // Busca de novo quando a pessoa entra na conta (o banco passa a mandar o nome dela)
  // e depois do "Publicar" (o convite vira acompanhamento).
  const chave = `${codigo}-${versao}-${contaReal ? 'conta' : 'visita'}`

  useEffect(() => {
    let viva = true

    verConvite(codigo).then((resultado) => {
      if (viva) {
        setCarga({ codigo, ...resultado })
      }
    })

    return () => {
      viva = false
    }
  }, [codigo, chave])

  // Só mostra "Abrindo…" na primeira vez; nas buscas seguintes a tela antiga fica até chegar a nova.
  const carregandoConvite = carga.codigo !== codigo
  const convite = carregandoConvite ? null : carga.convite
  const anuncios = convite?.anuncios || []
  const tela = telaDoConvite(convite)
  const saudacao = convite?.nome ? `Oi, ${convite.nome}! ` : ''
  const outroNumero = Boolean(contaReal && convite?.telefone_final && !convite?.e_seu)
  const faltaBairro = anuncios.some((anuncio) => !anuncio.bairro) && !bairroDaConta
  const voltar = `/convite/${codigo}`

  // "Publicar meus anúncios".
  // Não recebe argumentos.
  // Não devolve valor.
  async function publicar() {
    if (!aceitou) {
      setErro('Marque a confirmação para publicar.')
      return
    }

    setEnviando(true)
    setErro('')
    const resposta = await aceitarConvite(codigo, true, bairro)
    setEnviando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    // O convite vira acompanhamento: busca de novo para mostrar "Aguardando revisão".
    setVersao((atual) => atual + 1)
  }

  // "Não quero": apaga tudo e o ISAC não manda mais convite para esse número.
  // Não recebe argumentos.
  // Não devolve valor.
  async function recusar() {
    setEnviando(true)
    setErro('')
    const resposta = await recusarConvite(codigo)
    setEnviando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setFim('recusado')
  }

  return (
    <CascaPagina>
      <main className="convite-aberto">
        {carregandoConvite ? <p aria-busy="true">Abrindo o convite…</p> : null}

        {fim === 'recusado' ? (
          <section className="convite-aberto__fim" role="status">
            <h1>Tudo certo, não vamos mais te mandar convites.</h1>
            <p>Os dados deste convite foram apagados. Se mudar de ideia, é só criar uma conta e publicar quando quiser.</p>
            <Link className="botao botao--secundario" to="/vitrine">Ver a vitrine do bairro</Link>
          </section>
        ) : null}

        {!fim && !carregandoConvite && tela === 'nao_vale' ? (
          <section className="convite-aberto__fim">
            <h1>Este convite não vale mais</h1>
            <p>{carga.erro || 'Ele venceu (o prazo é de 7 dias) ou foi recusado.'}</p>
            <Link className="botao botao--secundario" to="/vitrine">Ver a vitrine do bairro</Link>
          </section>
        ) : null}

        {!fim && tela === 'dono' ? <TelaDoDono convite={convite} codigo={codigo} /> : null}
        {!fim && tela === 'visitante' ? <TelaDoVisitante convite={convite} /> : null}

        {!fim && tela === 'aberto' ? (
          <>
            <header className="convite-aberto__cabeca">
              <p className="convite-aberto__olho">CONVITE DO INSTITUTO ISAC</p>
              <h1>
                {saudacao}
                {anuncios.length > 1 ? `Seus ${anuncios.length} anúncios chegaram` : 'Seu anúncio chegou'}
              </h1>
              <p>
                Vimos {anuncios.length > 1 ? 'estes anúncios' : 'este anúncio'} {convite.grupo ? `no ${convite.grupo}` : 'no grupo do bairro'} e
                preparamos tudo para você publicar de graça no ISAC Conecta. Confira e decida.
              </p>
              <p className="convite-aberto__prazo">
                {convite.telefone_final && !convite.e_seu ? `Convite para o telefone terminado em ${convite.telefone_final.slice(-4)} · ` : ''}
                {textoDoPrazo(convite.expira_em)}
              </p>
            </header>

            <ul className="convite-aberto__lista">
              {anuncios.map((anuncio, posicao) => (
                <AnuncioDoConvite key={`${anuncio.titulo}-${posicao}`} anuncio={anuncio} />
              ))}
            </ul>

            <section className="convite-aberto__decidir">
              {outroNumero ? (
                <Alerta tipo="atencao" titulo="Você entrou com outro número">
                  Este convite é para o telefone terminado em {convite.telefone_final.slice(-4)}. Saia e entre com esse número
                  para publicar.
                </Alerta>
              ) : null}

              {carregando || outroNumero ? null : contaReal ? (
                <>
                  {faltaBairro ? (
                    <div className="campo">
                      <label htmlFor="bairro-convite">Seu bairro</label>
                      <input id="bairro-convite" value={bairro} maxLength={60} onChange={(evento) => setBairro(evento.target.value)} />
                    </div>
                  ) : null}
                  <label className="convite-aberto__aceite">
                    <input type="checkbox" checked={aceitou} onChange={(evento) => setAceitou(evento.target.checked)} />
                    <span>{AVISO_RESPONSABILIDADE}</span>
                  </label>
                  <Botao tipo="destaque" onClick={publicar} desabilitado={enviando}>
                    {enviando ? 'Enviando…' : anuncios.length > 1 ? 'Publicar meus anúncios' : 'Publicar meu anúncio'}
                  </Botao>
                </>
              ) : (
                <>
                  <p>Para publicar, entre com o telefone que recebeu o convite. Ainda não tem conta? É grátis.</p>
                  <div className="convite-aberto__botoes">
                    <Link className="botao botao--destaque" to={linkComVolta('/entrar', voltar)}>Entrar e publicar</Link>
                    <Link className="botao botao--secundario" to={linkComVolta('/cadastro', voltar)}>Criar conta grátis</Link>
                  </div>
                </>
              )}

              {erro ? <p className="convite-aberto__erro" role="alert">{erro}</p> : null}

              {confirmarRecusa ? (
                <Alerta tipo="atencao" titulo="Tem certeza?">
                  Os dados deste convite serão apagados e o ISAC não vai mais te mandar convites.
                  <span className="convite-aberto__botoes">
                    <Botao tipo="cancelar" onClick={() => setConfirmarRecusa(false)} desabilitado={enviando}>Voltar</Botao>
                    <Botao tipo="perigo" onClick={recusar} desabilitado={enviando}>Sim, não quero</Botao>
                  </span>
                </Alerta>
              ) : (
                <button type="button" className="convite-aberto__nao-quero" onClick={() => setConfirmarRecusa(true)}>
                  Não quero publicar
                </button>
              )}
            </section>
          </>
        ) : null}
      </main>
    </CascaPagina>
  )
}
