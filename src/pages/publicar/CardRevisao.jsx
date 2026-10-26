import { useState } from 'react'
import Botao from '../../components/Botao.jsx'
import SeletorFotos from '../../components/SeletorFotos.jsx'
import { useCategoriasLigadas } from '../../hooks/useCategoriasLigadas.js'
import { filtrarLigadas } from '../../utils/categoriasLigadas.js'
import {
  CATEGORIAS_DO_ANUNCIO,
  mascararWhatsapp,
  nomeDaCategoria,
  precisaDeFoto,
  textoDoPreco,
} from '../../utils/rascunhoAnuncio.js'

// Acha a mensagem de um campo, se ele estiver errado.
// Recebe a lista de erros e o nome do campo.
// Devolve a frase, ou vazio.
function erroDoCampo(erros, campo) {
  return erros.find((erro) => erro.campo === campo)?.mensagem || ''
}

// Um card da revisão: dá para editar título, categoria, preço e descrição, pôr fotos ou descartar.
// Recebe o rascunho, os erros daquele card, a mudança de um campo, o descarte,
// e as fotos: adicionar (arquivos), tirar (chave da foto) e se está otimizando.
// Devolve o card. Se tiver alerta, o aviso aparece em cima.
export default function CardRevisao({
  rascunho,
  erros,
  repetidoNaLista,
  onMudar,
  onDescartar,
  onAdicionarFotos,
  onRemoverFoto,
  otimizando = false,
}) {
  // A falta de foto não abre os campos de texto: a foto tem o lugar dela embaixo.
  const errosDeTexto = erros.filter((erro) => erro.campo !== 'fotos')
  const [editando, setEditando] = useState(() => errosDeTexto.length > 0)
  // Só as categorias que a equipe deixou ligadas (Etapa 9c).
  const ligadas = useCategoriasLigadas()
  const aberto = editando || errosDeTexto.length > 0
  const mostrarRepetido = Boolean(repetidoNaLista || rascunho.repetido)
  const contato = mascararWhatsapp(rascunho.whatsapp)
  const preco = textoDoPreco(rascunho.precoTexto, rascunho.tipoPreco)
  const erroTitulo = erroDoCampo(erros, 'titulo')
  const erroCategoria = erroDoCampo(erros, 'categoria')
  const erroPreco = erroDoCampo(erros, 'preco')
  const erroWhatsapp = erroDoCampo(erros, 'whatsapp')
  const erroBairro = erroDoCampo(erros, 'bairro')

  return (
    <article className={rascunho.alerta ? 'publicar-card publicar-card--alerta' : 'publicar-card'}>
      {rascunho.alerta ? (
        <p className="publicar-card__aviso publicar-card__aviso--alerta">{rascunho.alerta}</p>
      ) : null}

      {mostrarRepetido ? (
        <p className="publicar-card__aviso publicar-card__aviso--repetido">
          Este anúncio apareceu mais de uma vez. Você pode descartar a cópia.
        </p>
      ) : null}

      {rascunho.jaPublicado ? (
        <p className="publicar-card__aviso publicar-card__aviso--alerta">
          Você já publicou um anúncio parecido.
        </p>
      ) : null}

      <div className="publicar-card__miolo">
        <div className="publicar-card__topo">
          <span className={`publicar-card__selo publicar-card__selo--${rascunho.categoria || 'vazio'}`}>
            {nomeDaCategoria(rascunho.categoria)}
          </span>
          {rascunho.incluidoManual ? <span className="publicar-card__manual">Você incluiu</span> : null}
          {rascunho.confianca < 0.6 ? <span className="publicar-card__confira">Confira</span> : null}
        </div>

        {aberto ? (
          <div className="publicar-card__campos">
            <div className={erroTitulo ? 'campo campo--invalido' : 'campo'}>
              <label htmlFor={`titulo-${rascunho.chave}`}>Título</label>
              <input
                id={`titulo-${rascunho.chave}`}
                value={rascunho.titulo}
                maxLength={80}
                onChange={(evento) => onMudar('titulo', evento.target.value)}
              />
              {erroTitulo ? <p className="campo__erro">{erroTitulo}</p> : null}
            </div>

            <div className={erroCategoria ? 'campo campo--invalido' : 'campo'}>
              <label htmlFor={`categoria-${rascunho.chave}`}>Categoria</label>
              <select
                id={`categoria-${rascunho.chave}`}
                value={rascunho.categoria}
                onChange={(evento) => onMudar('categoria', evento.target.value)}
              >
                <option value="">Escolha a categoria</option>
                {filtrarLigadas(CATEGORIAS_DO_ANUNCIO, ligadas).map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>{categoria.nome}</option>
                ))}
              </select>
              {erroCategoria ? <p className="campo__erro">{erroCategoria}</p> : null}
            </div>

            <div className={erroPreco ? 'campo campo--invalido' : 'campo'}>
              <label htmlFor={`preco-${rascunho.chave}`}>Preço</label>
              <input
                id={`preco-${rascunho.chave}`}
                value={rascunho.precoTexto}
                inputMode="decimal"
                placeholder="R$ 0,00 ou deixe vazio para A combinar"
                onChange={(evento) => onMudar('precoTexto', evento.target.value)}
              />
              {erroPreco ? <p className="campo__erro">{erroPreco}</p> : null}
            </div>

            <div className="campo">
              <label htmlFor={`descricao-${rascunho.chave}`}>Descrição</label>
              <textarea
                id={`descricao-${rascunho.chave}`}
                value={rascunho.descricao}
                maxLength={1000}
                rows={3}
                onChange={(evento) => onMudar('descricao', evento.target.value)}
              />
            </div>

            <div className="publicar-card__par">
              {rascunho.whatsappTravado ? (
                // Morador: o número é o da conta e não muda aqui (D16).
                <div className="campo">
                  <span className="campo__rotulo">WhatsApp</span>
                  <p className="publicar-card__travado">
                    <strong>{contato}</strong>
                    <span>É o número da sua conta. Ninguém publica com o número de outra pessoa.</span>
                  </p>
                </div>
              ) : (
                <div className={erroWhatsapp ? 'campo campo--invalido' : 'campo'}>
                  <label htmlFor={`whatsapp-${rascunho.chave}`}>WhatsApp com DDD</label>
                  <input
                    id={`whatsapp-${rascunho.chave}`}
                    value={rascunho.whatsapp}
                    inputMode="numeric"
                    placeholder="81999999999"
                    onChange={(evento) => onMudar('whatsapp', evento.target.value)}
                  />
                  {erroWhatsapp ? <p className="campo__erro">{erroWhatsapp}</p> : null}
                </div>
              )}
              <div className={erroBairro ? 'campo campo--invalido' : 'campo'}>
                <label htmlFor={`bairro-${rascunho.chave}`}>Bairro</label>
                <input
                  id={`bairro-${rascunho.chave}`}
                  value={rascunho.bairro}
                  maxLength={60}
                  onChange={(evento) => onMudar('bairro', evento.target.value)}
                />
                {erroBairro ? <p className="campo__erro">{erroBairro}</p> : null}
              </div>
            </div>
          </div>
        ) : (
          <>
            <h2>{rascunho.titulo}</h2>
            <div className="publicar-card__fatos">
              <p>
                <span>Preço</span>
                <strong>{preco}</strong>
              </p>
              <p>
                <span>Contato</span>
                <strong>{contato || 'Sem WhatsApp'}</strong>
              </p>
            </div>
            {rascunho.descricao ? <p className="publicar-card__descricao">{rascunho.descricao}</p> : null}
            {rascunho.textoOriginal ? <p className="publicar-card__citacao">“{rascunho.textoOriginal}”</p> : null}
          </>
        )}

        <SeletorFotos
          id={`fotos-${rascunho.chave}`}
          fotos={rascunho.fotos || []}
          obrigatoria={precisaDeFoto(rascunho.categoria)}
          otimizando={otimizando}
          erro={erroDoCampo(erros, 'fotos')}
          onEscolher={onAdicionarFotos}
          onRemover={onRemoverFoto}
        />

        <div className="publicar-card__acoes">
          <Botao tipo="perigo-contorno" onClick={onDescartar}>Descartar</Botao>
          {errosDeTexto.length === 0 ? (
            <button type="button" className="publicar-card__editar" onClick={() => setEditando((atual) => !atual)}>
              {editando ? 'Fechar edição' : 'Editar'}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
