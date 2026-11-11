import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Botao from '../components/Botao.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { IconeCadeado, IconeConversa, IconeEscudo, IconeRelogio, IconeVerificado } from '../components/Icones.jsx'
import { CONTATO_ISAC } from '../dados/contatoIsac.js'
import { useConfirmacaoTelefone } from '../hooks/useConfirmacaoTelefone.js'
import { gerarCodigoDoTelefone } from '../services/telefone.js'
import { finalDoTelefone, formatarCodigo, montarLinkDeConfirmacao } from '../utils/confirmarTelefone.js'
import { destinoSeguro } from '../utils/destinoSeguro.js'
import PainelConta from './conta/PainelConta.jsx'
import './Conta.css'
import './ConfirmarTelefone.css'

// =============================================================================
// CONFIRME SEU WHATSAPP (D24 · opção B: precisa confirmar para publicar)
// "WhatsApp ao contrário": a pessoa gera um código e manda pelo WhatsApp para
// o número do ISAC. A mensagem chega VINDA do número dela, e isso prova que o
// número é dela. A equipe confere e confirma (etapa 3).
//
// Endereço: /confirmar-telefone?voltar=/publicar
// (depois de confirmado, o botão Continuar leva para o "voltar", só dentro do site).
// =============================================================================

// Por que confirmar (painel verde, só no computador).
const MOTIVOS = [
  {
    Icone: IconeEscudo,
    titulo: 'Ninguém usa o seu número.',
    texto: 'Sem a confirmação, alguém poderia criar uma conta com o seu telefone e anunciar no seu nome.',
  },
  {
    Icone: IconeCadeado,
    titulo: 'O código é só seu.',
    texto: 'O ISAC guarda o código embaralhado. Ele vale por 24 horas e só a equipe consegue conferir.',
  },
  {
    Icone: IconeRelogio,
    titulo: 'Uma vez só.',
    texto: 'Depois de confirmado, você publica quantas vezes quiser.',
  },
]

// Os três passos depois que o código aparece.
// Recebe o final do telefone da conta (ex.: "7777").
// Devolve a lista numerada.
function PassosDoCodigo({ final }) {
  return (
    <ol className="confirmar-tel__passos">
      <li>
        Toque em <strong>Enviar pelo WhatsApp</strong>. A mensagem já vai escrita, com o código.
      </li>
      <li>
        Mande do <strong>número da sua conta</strong>
        {final ? <> (terminado em {final})</> : null}, sem mudar a mensagem.
      </li>
      <li>
        A equipe do ISAC confere e confirma. Pode levar algumas horas: você pode fechar o app e voltar
        depois.
      </li>
    </ol>
  )
}

// Tela "Confirme seu WhatsApp".
// Não recebe propriedades (o "voltar" vem do endereço).
// Devolve a página: conferindo, já confirmado, sem número do ISAC, ou os passos do código.
export default function ConfirmarTelefone() {
  const navigate = useNavigate()
  const [parametros] = useSearchParams()
  const voltar = destinoSeguro(parametros.get('voltar') || '/publicar')
  const { carregando, confirmado, telefone, erro, conferir } = useConfirmacaoTelefone()

  const [codigo, setCodigo] = useState('')
  const [gerando, setGerando] = useState(false)
  const [erroCodigo, setErroCodigo] = useState('')
  const [aindaNao, setAindaNao] = useState(false)

  const linkWhatsApp = montarLinkDeConfirmacao(CONTATO_ISAC.whatsapp, codigo)
  const final = finalDoTelefone(telefone)

  // Pede um código novo ao banco. O anterior (se houver) deixa de valer.
  // Não recebe argumentos. Não devolve valor.
  async function gerarCodigo() {
    setGerando(true)
    setErroCodigo('')
    setAindaNao(false)
    const resposta = await gerarCodigoDoTelefone()
    setGerando(false)

    if (resposta.jaConfirmado) {
      await conferir()
      return
    }

    if (resposta.erro) {
      setErroCodigo(resposta.erro)
      return
    }

    setCodigo(resposta.codigo)
  }

  // "Já enviei, conferir": pergunta ao banco se a equipe já confirmou.
  // Não recebe argumentos. Não devolve valor.
  async function conferirAgora() {
    const resposta = await conferir()
    setAindaNao(!resposta.confirmado)
  }

  return (
    <CascaPagina>
      <main className="conta conta--duas-colunas conta--confirmar-tel">
        <div className="conta__coluna">
          <header className="conta__faixa">
            <p className="conta__olho">SEGURANÇA DA SUA CONTA</p>
            <h1>Confirme seu WhatsApp</h1>
            <p className="conta__resumo">Antes do primeiro anúncio, mostre que o número da conta é seu. É grátis e leva um minuto.</p>
          </header>

          <section className="conta__formulario confirmar-tel" aria-live="polite">
            {carregando && !codigo ? <p className="confirmar-tel__conferindo">Conferindo o seu telefone…</p> : null}

            {!carregando && erro ? (
              <Alerta tipo="erro" titulo="Não deu para conferir agora">
                {erro}
              </Alerta>
            ) : null}

            {/* 1. Já confirmado: segue para onde a pessoa queria ir. */}
            {!carregando && confirmado ? (
              <div className="confirmar-tel__pronto">
                <span className="confirmar-tel__pronto-icone" aria-hidden="true">
                  <IconeVerificado />
                </span>
                <h2>Seu WhatsApp está confirmado</h2>
                <p>Agora você já pode publicar seus anúncios.</p>
                <Botao tipo="primario" icone className="botao--largo" onClick={() => navigate(voltar)}>
                  Continuar
                </Botao>
              </div>
            ) : null}

            {/* 2. O ISAC ainda não colocou o número (variável VITE_ISAC_WHATSAPP vazia). */}
            {!carregando && !confirmado && !erro && !CONTATO_ISAC.whatsapp ? (
              <Alerta tipo="atencao" titulo="A confirmação ainda não está disponível">
                O número do WhatsApp do ISAC ainda não foi configurado. Tente de novo mais tarde.
              </Alerta>
            ) : null}

            {/* 3. Ainda não gerou o código. */}
            {!confirmado && !erro && CONTATO_ISAC.whatsapp && !codigo && !carregando ? (
              <>
                <p className="confirmar-tel__texto">
                  Vamos gerar um código de 6 números. Você manda esse código para o WhatsApp do ISAC, do número da
                  sua conta{final ? <> (terminado em <strong>{final}</strong>)</> : null}.
                </p>
                {erroCodigo ? (
                  <Alerta tipo="erro" titulo="Não deu para gerar o código">
                    {erroCodigo}
                  </Alerta>
                ) : null}
                <Botao tipo="primario" icone className="botao--largo" desabilitado={gerando} onClick={gerarCodigo}>
                  {gerando ? 'Gerando…' : 'Gerar meu código'}
                </Botao>
              </>
            ) : null}

            {/* 4. Código na tela: mandar pelo WhatsApp e esperar a equipe. */}
            {!confirmado && codigo ? (
              <>
                <div className="confirmar-tel__codigo">
                  <span>Seu código</span>
                  <strong aria-label={`Código ${codigo.split('').join(' ')}`}>{formatarCodigo(codigo)}</strong>
                  <small>Vale por 24 horas. Se gerar outro, este deixa de valer.</small>
                </div>

                <PassosDoCodigo final={final} />

                {/* Link do WhatsApp com o texto codificado (montarLinkDeConfirmacao). Abre em outra aba. */}
                <a className="botao botao--whatsapp botao--largo" href={linkWhatsApp} target="_blank" rel="noopener noreferrer">
                  <IconeConversa />
                  Enviar pelo WhatsApp
                </a>

                <Botao tipo="secundario" className="botao--largo" desabilitado={carregando} onClick={conferirAgora}>
                  {carregando ? 'Conferindo…' : 'Já enviei, conferir'}
                </Botao>

                {aindaNao ? (
                  <p className="confirmar-tel__aguardando">
                    Ainda não foi confirmado. A equipe confere assim que puder; esta tela confere de novo sozinha quando
                    você voltar para o app.
                  </p>
                ) : null}

                {erroCodigo ? <p className="campo__erro">{erroCodigo}</p> : null}

                <button type="button" className="confirmar-tel__outro" disabled={gerando} onClick={gerarCodigo}>
                  Gerar outro código
                </button>
              </>
            ) : null}
          </section>
        </div>

        <PainelConta
          olho="Por que confirmar"
          titulo="Só você anuncia com o seu número."
          itens={MOTIVOS}
          rodape="É grátis: você só manda uma mensagem pelo WhatsApp."
          IconeRodape={IconeVerificado}
        />
      </main>
    </CascaPagina>
  )
}
