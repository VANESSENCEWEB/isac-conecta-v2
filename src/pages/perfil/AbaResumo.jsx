import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconeMais } from '../../components/Icones.jsx'
import SeloStatus from '../../components/SeloStatus.jsx'
import { useFavoritos } from '../../contexto/favoritos.js'
import { listarMeusAnuncios } from '../../services/meusAnuncios.js'
import { listarFila } from '../../services/moderacao.js'
import { formatarPreco } from '../../utils/formatarPreco.js'
import { contarPorStatus, ordenarMeusAnuncios } from '../../utils/meusAnuncios.js'
import AjudaIsac from './AjudaIsac.jsx'

// Um número em destaque (ex.: "3 · No ar"). Vira link quando tem para onde ir.
// Recebe o número, o rótulo, o destino (opcional) e o tom (para a cor).
// Devolve o bloco.
function Numero({ valor, rotulo, para, tom = '' }) {
  const conteudo = (
    <>
      <strong>{valor}</strong>
      <span>{rotulo}</span>
    </>
  )
  const classe = `perfil-numero ${tom ? `perfil-numero--${tom}` : ''}`

  return para ? <Link className={classe} to={para}>{conteudo}</Link> : <div className={classe}>{conteudo}</div>
}

// Resumo de quem anuncia: números, os últimos anúncios e a ajuda.
// Recebe o papel (o comércio ganha o atalho "Meu negócio").
// Devolve a aba.
function ResumoDeQuemAnuncia({ papel }) {
  const { idsFavoritos = [] } = useFavoritos()
  const [carga, setCarga] = useState({ pronta: false, anuncios: [] })

  useEffect(() => {
    let viva = true

    listarMeusAnuncios().then((resultado) => {
      if (viva) {
        setCarga({ pronta: true, anuncios: ordenarMeusAnuncios(resultado.anuncios) })
      }
    })

    return () => {
      viva = false
    }
  }, [])

  const contagem = contarPorStatus(carga.anuncios)
  const ultimos = carga.anuncios.slice(0, 3)

  return (
    <>
      <div className="perfil-numeros">
        <Numero valor={contagem.ativo} rotulo="No ar" tom="ativo" para="/meus-anuncios" />
        <Numero valor={contagem.pendente} rotulo="Em análise" tom="pendente" para="/meus-anuncios" />
        <Numero valor={contagem.ajuste} rotulo="Pedem ajuste" tom="ajuste" para="/meus-anuncios" />
        <Numero valor={idsFavoritos.length} rotulo="Salvos" />
      </div>

      <section className="perfil-bloco" aria-labelledby="titulo-ultimos">
        <div className="perfil-bloco__cabeca">
          <h2 id="titulo-ultimos">Seus últimos anúncios</h2>
          <Link to="/meus-anuncios">Ver todos</Link>
        </div>
        {!carga.pronta ? <p aria-busy="true">Carregando…</p> : null}
        {carga.pronta && ultimos.length === 0 ? (
          <div className="perfil-primeiro">
            <p className="perfil-primeiro__titulo">Você ainda não publicou nada</p>
            <p className="perfil-primeiro__texto">Anunciar é grátis e leva cerca de um minuto. A equipe confere e seu anúncio aparece para o bairro.</p>
            <Link className="botao botao--destaque botao--pulsar perfil-primeiro__botao" to="/publicar">
              <IconeMais />
              Publicar meu anúncio
            </Link>
          </div>
        ) : null}
        <ul className="perfil-lista">
          {ultimos.map((anuncio) => {
            const preco = formatarPreco(anuncio)
            return (
              <li key={anuncio.id}>
                <Link className="perfil-lista__item" to={`/meus-anuncios/${anuncio.id}`}>
                  {anuncio.fotos[0] ? <img src={anuncio.fotos[0]} alt="" /> : <span className="perfil-lista__sem-foto" aria-hidden="true" />}
                  <span className="perfil-lista__texto">
                    <strong>{anuncio.titulo}</strong>
                    <span>{preco.principal}{preco.sufixo} · {anuncio.bairro}</span>
                  </span>
                  <SeloStatus status={anuncio.status} />
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {papel === 'comercio' ? (
        <section className="perfil-bloco perfil-bloco--negocio" aria-labelledby="titulo-negocio">
          <h2 id="titulo-negocio">Seu negócio</h2>
          <p>Destaque seus anúncios na vitrine e peça o selo de verificado. Parte do valor ajuda o ISAC.</p>
          <Link className="botao botao--primario" to="/negocio">Abrir área do comércio</Link>
        </section>
      ) : null}

      <AjudaIsac />
    </>
  )
}

// Resumo da equipe do ISAC: quantos anúncios esperam na fila e os atalhos.
// Não recebe propriedades.
// Devolve a aba.
function ResumoDaEquipe() {
  const [fila, setFila] = useState(null)

  useEffect(() => {
    let viva = true

    listarFila().then((resultado) => {
      if (viva) {
        setFila(resultado.anuncios)
      }
    })

    return () => {
      viva = false
    }
  }, [])

  const comAlerta = (fila || []).filter((anuncio) => anuncio.alertaIa).length

  return (
    <>
      <div className="perfil-numeros">
        <Numero valor={fila ? fila.length : '…'} rotulo="Esperando na fila" tom="pendente" para="/equipe/fila" />
        <Numero valor={fila ? comAlerta : '…'} rotulo="Com alerta da IA" tom="recusado" para="/equipe/fila" />
      </div>
      <section className="perfil-bloco" aria-labelledby="titulo-atalhos">
        <h2 id="titulo-atalhos">Atalhos da equipe</h2>
        <div className="perfil-atalhos">
          <Link className="botao botao--primario" to="/equipe/fila">Abrir a fila</Link>
          <Link className="botao botao--secundario" to="/equipe/denuncias">Denúncias</Link>
          <Link className="botao botao--secundario" to="/equipe/painel">Painel de impacto</Link>
        </div>
      </section>
    </>
  )
}

// Aba Resumo: muda conforme o papel da conta.
// Recebe o papel.
// Devolve o resumo certo.
export default function AbaResumo({ papel }) {
  return papel === 'moderador' ? <ResumoDaEquipe /> : <ResumoDeQuemAnuncia papel={papel} />
}
