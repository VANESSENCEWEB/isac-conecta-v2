import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import { Campo } from '../../components/Campo.jsx'
import SeloWhatsapp from '../../components/SeloWhatsapp.jsx'
import { useConfirmacaoTelefone } from '../../hooks/useConfirmacaoTelefone.js'
import { useSessao } from '../../hooks/useSessao.js'
import { salvarMeusDados } from '../../services/perfil.js'
import { mascararWhatsapp } from '../../utils/rascunhoAnuncio.js'
import CodigoNoPerfil from './CodigoNoPerfil.jsx'
import FotoDePerfil from './FotoDePerfil.jsx'

// Aba "Meus dados": a foto de perfil, o nome e o bairro. O telefone só aparece (mascarado).
// Recebe a conta e o aviso de que ela mudou (para o cartão do topo atualizar).
// Devolve o formulário.
export default function AbaDados({ conta, onSalvou }) {
  const { atualizarConta } = useSessao()
  const navigate = useNavigate()
  // O telefone desta conta já foi confirmado pela equipe?
  const { carregando: conferindo, confirmado, erro: erroConfirmacao } = useConfirmacaoTelefone()
  const [nome, setNome] = useState(conta.nome)
  const [bairro, setBairro] = useState(conta.bairro)
  const [salvando, setSalvando] = useState(false)
  const [resultado, setResultado] = useState({ erro: '', ok: false })

  // Salva no banco e atualiza o nome no app inteiro.
  // Recebe o envio do formulário.
  // Não devolve valor.
  async function aoSalvar(evento) {
    evento.preventDefault()
    setSalvando(true)
    const resposta = await salvarMeusDados({ nome, bairro })
    setSalvando(false)

    if (resposta.erro) {
      setResultado({ erro: resposta.erro, ok: false })
      return
    }

    setNome(resposta.conta.nome)
    atualizarConta(resposta.conta)
    onSalvou(resposta.conta)
    setResultado({ erro: '', ok: true })
  }

  return (
    <>
    <FotoDePerfil conta={conta} onMudou={onSalvou} />
    <section className="perfil-bloco" aria-labelledby="titulo-dados">
      <h2 id="titulo-dados">Meus dados</h2>
      <form className="perfil-formulario" onSubmit={aoSalvar} noValidate>
        <Campo id="perfil-nome" rotulo="Nome" valor={nome} maxLength={40} autoComplete="name" onChange={(valor) => { setNome(valor); setResultado({ erro: '', ok: false }) }} />
        <Campo id="perfil-bairro" rotulo="Bairro" valor={bairro} maxLength={60} onChange={(valor) => { setBairro(valor); setResultado({ erro: '', ok: false }) }} ajuda="Aparece no seu perfil e ajuda a vizinhança a te encontrar." />
        <p className="perfil-dado">
          <span>Telefone (login e WhatsApp dos anúncios)</span>
          <strong>{mascararWhatsapp(conta.telefone) || '—'}</strong>
          <span>Para trocar o telefone, fale com o ISAC.</span>
        </p>
        {!conferindo && !erroConfirmacao && confirmado ? (
          <p className="perfil-dado perfil-dado--confirmado">
            <SeloWhatsapp />
            <span>A equipe do ISAC já confirmou que este WhatsApp é seu. O selo aparece nos seus anúncios.</span>
          </p>
        ) : null}
        {!conferindo && !erroConfirmacao && !confirmado ? (
          <Alerta tipo="atencao" titulo="WhatsApp ainda não confirmado">
            Confirme para poder publicar e para o selo &ldquo;WhatsApp confirmado&rdquo; aparecer nos seus anúncios.
            <div className="perfil-alerta-acao">
              <Botao tipo="secundario" className="botao--largo" onClick={() => navigate('/confirmar-telefone')}>
                Confirmar meu WhatsApp
              </Botao>
            </div>
          </Alerta>
        ) : null}
        {resultado.erro ? <Alerta tipo="erro" titulo="Não foi possível salvar">{resultado.erro}</Alerta> : null}
        {resultado.ok ? <Alerta tipo="informacao" titulo="Dados salvos">Seu nome e bairro foram atualizados.</Alerta> : null}
        <Botao tipo="primario" type="submit" desabilitado={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Botao>
      </form>
    </section>
    <CodigoNoPerfil />
    </>
  )
}
