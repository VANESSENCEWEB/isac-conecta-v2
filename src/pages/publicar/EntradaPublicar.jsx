import { useRef } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import { LIMITE_DE_CARACTERES } from '../../services/ia.js'
import { nomeParaMostrar } from '../../utils/conversaWhatsApp.js'
import { AvisoProibido, AvisoResponsabilidade } from './AvisosPublicar.jsx'
import EscolherAutor from './EscolherAutor.jsx'
import GuiaExportar from './GuiaExportar.jsx'
import PassosPublicar from './PassosPublicar.jsx'

// Primeiro passo: colar a mensagem ou importar o .txt do WhatsApp.
// Recebe o texto, o que fazer ao digitar, o aviso de corte, o nome do arquivo,
// a leitura do arquivo, a remoção do arquivo, quem escreveu na conversa
// ("Qual desses é você?"), o erro e o clique em analisar.
// Devolve o campo, o botão de importar e o botão Processar com IA.
// Celular, de cima para baixo: instrução, campo, botão Processar com IA, "ou" importar a conversa,
// avisos e, por último, o guia "Como tirar a conversa do WhatsApp".
// Computador: o campo e os botões à esquerda; os avisos e o guia à direita.
export default function EntradaPublicar({
  texto,
  onTexto,
  avisoCorte,
  nomeArquivo,
  onArquivo,
  onTirarArquivo,
  autores = [],
  autorEscolhido = '',
  autorSugerido = '',
  onEscolherAutor,
  onTrocarAutor,
  erro,
  onAnalisar,
}) {
  const refArquivo = useRef(null)
  // Conversa com várias pessoas e ninguém escolhido ainda: mostra a pergunta no lugar do campo.
  const perguntarAutor = autores.length > 1 && !autorEscolhido
  const podeAnalisar = !perguntarAutor && texto.trim().length >= 5

  // Abre o seletor de arquivo do aparelho.
  // Não recebe argumentos.
  // Não devolve valor.
  function escolherArquivo() {
    refArquivo.current?.click()
  }

  // Lê o arquivo escolhido e entrega para a página.
  // Recebe a mudança do input.
  // Não devolve valor. Limpa o input para o mesmo arquivo poder entrar de novo.
  function aoEscolher(evento) {
    const arquivo = evento.target.files?.[0]
    evento.target.value = ''

    if (arquivo) {
      onArquivo(arquivo)
    }
  }

  return (
    <section className="publicar__bloco">
      <PassosPublicar atual="entrada" titulo="Publicar anúncio" />

      <header className="publicar__intro">
        <h1>Como você quer publicar?</h1>
        <p>Cole a mensagem do grupo, importe a conversa ou escreva do seu jeito. A IA monta o anúncio com um texto caprichado para você conferir.</p>
      </header>

      <div className="publicar__entrada-grade">
        <div className="publicar__entrada-principal">
          {perguntarAutor ? null : (
            <div className="campo">
              <label htmlFor="texto-anuncio">{autorEscolhido ? 'Suas mensagens' : 'Cole ou escreva a mensagem'}</label>
              <textarea
                id="texto-anuncio"
                value={texto}
                placeholder="Cole aqui ou escreva do seu jeito: o que é, o preço, o bairro e o contato."
                onChange={(evento) => onTexto(evento.target.value)}
              />
              <p className="campo__ajuda">
                {texto.length.toLocaleString('pt-BR')} / {LIMITE_DE_CARACTERES.toLocaleString('pt-BR')} caracteres
              </p>
            </div>
          )}

          {perguntarAutor ? null : (
            <div className="publicar__acao">
              <Botao
                tipo="primario"
                icone
                className="botao--largo"
                desabilitado={!podeAnalisar}
                onClick={onAnalisar}
              >
                Processar com IA
              </Botao>
            </div>
          )}

          <div className="publicar__importar">
            <p className="publicar__ou">
              <span>ou, se preferir</span>
            </p>
            <input
              ref={refArquivo}
              className="publicar__arquivo"
              type="file"
              accept=".txt"
              aria-label="Arquivo .txt da conversa"
              onChange={aoEscolher}
            />
            <Botao tipo="secundario" className="botao--largo" onClick={escolherArquivo}>
              Importar conversa (.txt)
            </Botao>
        </div>

        {nomeArquivo ? (
          <div className="publicar__arquivo-escolhido">
            <p>
              <strong>{nomeArquivo}</strong>
              <span>
                {autorEscolhido
                  ? `Só as mensagens de ${nomeParaMostrar(autorEscolhido)} estão no campo. Você pode editar antes de analisar.`
                  : perguntarAutor
                    ? 'Conversa carregada. Escolha abaixo quem é você.'
                    : 'Texto carregado no campo acima. Você pode editar antes de analisar.'}
              </span>
              {autorEscolhido && autores.length > 1 ? (
                <button type="button" className="publicar__trocar-autor" onClick={onTrocarAutor}>
                  Não sou eu · trocar
                </button>
              ) : null}
            </p>
            <button type="button" onClick={onTirarArquivo} aria-label="Tirar o arquivo importado">
              ×
            </button>
          </div>
        ) : null}

        {perguntarAutor ? (
          <EscolherAutor
            autores={autores}
            sugerido={autorSugerido}
            onEscolher={onEscolherAutor}
            onCancelar={onTirarArquivo}
          />
        ) : null}

        {avisoCorte ? (
          <Alerta tipo="atencao" titulo="O texto foi cortado">
            {avisoCorte}
          </Alerta>
        ) : null}

        {erro ? (
          <Alerta tipo="erro" titulo="Não deu para continuar">
            {erro}
          </Alerta>
        ) : null}

        <p className="publicar__privacidade">
          Só as suas mensagens vão para a IA. Os nomes são tirados antes do envio, e só os anúncios ficam salvos.
        </p>

        </div>

        <div className="publicar__entrada-avisos">
          <AvisoResponsabilidade />
          <AvisoProibido />
        </div>

        <div className="publicar__entrada-guia">
          <GuiaExportar />
        </div>
      </div>
    </section>
  )
}
