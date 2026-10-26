import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import SeletorFotos from '../../components/SeletorFotos.jsx'
import { IconeVoltar } from '../../components/Icones.jsx'
import { useCategoriasLigadas } from '../../hooks/useCategoriasLigadas.js'
import { enviarFotos, posicoesLivres, removerFoto } from '../../services/fotos.js'
import { buscarMeuAnuncio, salvarEdicao } from '../../services/meusAnuncios.js'
import { filtrarLigadas } from '../../utils/categoriasLigadas.js'
import { acoesDoStatus, errosDaEdicao, formularioDoAnuncio } from '../../utils/meusAnuncios.js'
import { FOTOS_POR_ANUNCIO, otimizarFoto } from '../../utils/otimizarFoto.js'
import { CATEGORIAS_DO_ANUNCIO, mascararWhatsapp, precisaDeFoto } from '../../utils/rascunhoAnuncio.js'
import './MeusAnuncios.css'

// Acha a mensagem de erro de um campo.
// Recebe a lista de erros e o nome do campo.
// Devolve a frase, ou vazio.
function erroDoCampo(erros, campo) {
  return erros.find((erro) => erro.campo === campo)?.mensagem || ''
}

// Editar um anúncio (Etapa 8). Ao salvar, ele volta para "pendente" e a equipe confere de novo.
// O WhatsApp não aparece para editar: é sempre o da conta (D16).
// Não recebe propriedades: o id vem da rota /meus-anuncios/:id/editar.
// Devolve a página.
export default function EditarAnuncio() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [carga, setCarga] = useState({ id: null, anuncio: null, erro: '' })
  const [formulario, setFormulario] = useState(null)
  // Categorias ligadas (a do anúncio continua na lista mesmo se a equipe desligou).
  const ligadas = useCategoriasLigadas()
  const [tentou, setTentou] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroServidor, setErroServidor] = useState('')
  // Fotos: as que já estão no anúncio (podem sair) e as novas (ainda no aparelho).
  const [fotosQueFicam, setFotosQueFicam] = useState([])
  const [fotosNovas, setFotosNovas] = useState([])
  const [otimizando, setOtimizando] = useState(false)
  const [erroFoto, setErroFoto] = useState('')

  useEffect(() => {
    let viva = true

    buscarMeuAnuncio(id).then((resultado) => {
      if (viva) {
        setCarga({ id, ...resultado })
        setFormulario(resultado.anuncio ? formularioDoAnuncio(resultado.anuncio) : null)
        setFotosQueFicam(resultado.anuncio?.listaDeFotos || [])
        setFotosNovas([])
      }
    })

    return () => {
      viva = false
    }
  }, [id])

  const anuncio = carga.id === id ? carga.anuncio : null
  const totalDeFotos = fotosQueFicam.length + fotosNovas.length
  const faltaFoto = Boolean(formulario) && precisaDeFoto(formulario.categoria) && totalDeFotos === 0
  const erros = formulario && tentou ? errosDaEdicao(formulario) : []

  // As fotos na ordem em que aparecem: primeiro as que já estavam, depois as novas.
  const fotosNaTela = [
    ...fotosQueFicam.map((foto) => ({ chave: `salva-${foto.id}`, url: foto.url })),
    ...fotosNovas,
  ]

  // Otimiza as fotos escolhidas e guarda para enviar ao salvar.
  // Recebe os arquivos escolhidos.
  // Não devolve valor.
  async function adicionarFotos(arquivos) {
    const cabem = FOTOS_POR_ANUNCIO - totalDeFotos
    const novas = []
    let problema = arquivos.length > cabem ? `O anúncio pode ter até ${FOTOS_POR_ANUNCIO} fotos.` : ''

    setOtimizando(true)

    for (const arquivo of arquivos.slice(0, cabem)) {
      const foto = await otimizarFoto(arquivo)

      if (foto.erro) {
        problema = foto.erro
        continue
      }

      novas.push({ ...foto, chave: crypto.randomUUID(), url: URL.createObjectURL(foto.arquivo) })
    }

    setOtimizando(false)
    setFotosNovas((atual) => [...atual, ...novas])
    setErroFoto(problema)
  }

  // Tira uma foto da tela. A que já estava no anúncio só sai de verdade ao salvar.
  // Recebe a chave da foto.
  // Não devolve valor.
  function tirarFoto(chave) {
    if (chave.startsWith('salva-')) {
      setFotosQueFicam((atual) => atual.filter((foto) => `salva-${foto.id}` !== chave))
      return
    }

    setFotosNovas((atual) => {
      const foto = atual.find((item) => item.chave === chave)
      if (foto) {
        URL.revokeObjectURL(foto.url)
      }
      return atual.filter((item) => item.chave !== chave)
    })
  }

  // Aplica as mudanças das fotos: tira as removidas e sobe as novas nas posições livres.
  // Não recebe argumentos.
  // Devolve a frase do erro, ou vazio.
  async function salvarFotos() {
    const removidas = (anuncio.listaDeFotos || []).filter((foto) => !fotosQueFicam.some((fica) => fica.id === foto.id))

    for (const foto of removidas) {
      const resultado = await removerFoto(foto)

      if (resultado.erro) {
        return resultado.erro
      }
    }

    if (fotosNovas.length) {
      const envio = await enviarFotos(id, fotosNovas, posicoesLivres(fotosQueFicam))
      return envio.erro
    }

    return ''
  }

  // Muda um campo do formulário.
  // Recebe o nome do campo e o valor novo.
  // Não devolve valor.
  function mudar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
    setErroServidor('')
  }

  // Confere e salva. Se der certo, volta para o detalhe do anúncio.
  // Recebe o envio do formulário.
  // Não devolve valor.
  async function aoSalvar(evento) {
    evento.preventDefault()
    setTentou(true)

    if (errosDaEdicao(formulario).length > 0 || faltaFoto) {
      return
    }

    setSalvando(true)
    const resultado = await salvarEdicao(id, formulario)
    const erroDasFotos = resultado.erro ? '' : await salvarFotos()
    setSalvando(false)

    if (resultado.erro || erroDasFotos) {
      setErroServidor(resultado.erro || erroDasFotos)
      return
    }

    navigate(`/meus-anuncios/${id}`)
  }

  if (carga.id !== id) {
    return (
      <CascaPagina>
        <main className="meus"><p aria-busy="true">Carregando…</p></main>
      </CascaPagina>
    )
  }

  if (!anuncio || !formulario || !acoesDoStatus(anuncio.status).editar) {
    return (
      <CascaPagina>
        <main className="meus">
          <div className="meus__vazio">
            <h2>Este anúncio não pode ser editado</h2>
            <p>Anúncios recusados ou encerrados não voltam. Publique um novo.</p>
            <Link to="/meus-anuncios">Voltar para Meus anúncios</Link>
          </div>
        </main>
      </CascaPagina>
    )
  }

  return (
    <CascaPagina>
      <main className="meus meu">
        <Link className="meu__voltar" to={`/meus-anuncios/${id}`}>
          <IconeVoltar />
          Voltar sem salvar
        </Link>

        <header className="meu__cabeca">
          <h1>Editar anúncio</h1>
          <p>Depois de salvar, ele volta para a análise da equipe do ISAC.</p>
        </header>

        {anuncio.status === 'ajuste' && anuncio.mensagem ? (
          <Alerta tipo="atencao" titulo={`O que a equipe pediu: ${anuncio.motivo}`}>
            {anuncio.mensagem}
          </Alerta>
        ) : null}

        {anuncio.status === 'ativo' ? (
          <Alerta tipo="informacao" titulo="Ele sai da vitrine enquanto é conferido">
            Seu anúncio está no ar. Ao salvar, ele fica em análise até a equipe aprovar de novo.
          </Alerta>
        ) : null}

        <form className="meu__formulario" onSubmit={aoSalvar} noValidate>
          <Campo id="titulo" rotulo="Título" erro={erroDoCampo(erros, 'titulo')}>
            <input id="titulo" value={formulario.titulo} maxLength={80} onChange={(e) => mudar('titulo', e.target.value)} />
          </Campo>

          <Campo id="categoria" rotulo="Categoria" erro={erroDoCampo(erros, 'categoria')}>
            <select id="categoria" value={formulario.categoria} onChange={(e) => mudar('categoria', e.target.value)}>
              <option value="">Escolha a categoria</option>
              {filtrarLigadas(CATEGORIAS_DO_ANUNCIO, ligadas, anuncio?.categoria).map((categoria) => (
                <option key={categoria.id} value={categoria.id}>{categoria.nome}</option>
              ))}
            </select>
          </Campo>

          <Campo id="preco" rotulo="Preço" erro={erroDoCampo(erros, 'preco')} ajuda="Deixe vazio para “A combinar”, ou 0 para “Grátis”.">
            <input id="preco" value={formulario.precoTexto} inputMode="decimal" onChange={(e) => mudar('precoTexto', e.target.value)} />
          </Campo>

          <Campo id="descricao" rotulo="Descrição" erro={erroDoCampo(erros, 'descricao')}>
            <textarea id="descricao" rows={4} maxLength={1000} value={formulario.descricao} onChange={(e) => mudar('descricao', e.target.value)} />
          </Campo>

          <Campo id="bairro" rotulo="Bairro" erro={erroDoCampo(erros, 'bairro')}>
            <input id="bairro" value={formulario.bairro} maxLength={60} onChange={(e) => mudar('bairro', e.target.value)} />
          </Campo>

          <SeletorFotos
            id="fotos-editar"
            fotos={fotosNaTela}
            obrigatoria={precisaDeFoto(formulario.categoria)}
            otimizando={otimizando}
            erro={erroFoto || (tentou && faltaFoto ? 'Produtos e imóveis precisam de pelo menos 1 foto.' : '')}
            onEscolher={adicionarFotos}
            onRemover={tirarFoto}
          />

          <p className="meu__whatsapp">
            <span>WhatsApp</span>
            <strong>{mascararWhatsapp(anuncio.whatsapp)}</strong>
            <span>É o número da sua conta e não muda aqui.</span>
          </p>

          {erroServidor ? (
            <Alerta tipo="erro" titulo="Não foi possível salvar">
              {erroServidor}
            </Alerta>
          ) : null}

          <Botao tipo="primario" type="submit" className="botao--largo" desabilitado={salvando}>
            {salvando ? 'Salvando…' : 'Salvar e enviar para análise'}
          </Botao>
        </form>
      </main>
    </CascaPagina>
  )
}

// Um campo do formulário com rótulo, ajuda e erro.
// Recebe o id do controle, o rótulo, o erro, a ajuda e o controle (input, select ou textarea).
// Devolve o bloco do campo.
function Campo({ id, rotulo, erro, ajuda, children }) {
  return (
    <div className={erro ? 'campo campo--invalido' : 'campo'}>
      <label htmlFor={id}>{rotulo}</label>
      {children}
      {ajuda ? <p className="campo__ajuda">{ajuda}</p> : null}
      {erro ? <p className="campo__erro">{erro}</p> : null}
    </div>
  )
}
