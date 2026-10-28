import { useRef, useState } from 'react'
import Alerta from '../../components/Alerta.jsx'
import Avatar from '../../components/Avatar.jsx'
import Botao from '../../components/Botao.jsx'
import { useSessao } from '../../hooks/useSessao.js'
import { removerMinhaFoto, trocarFotoDePerfil } from '../../services/perfil.js'
import { LADO_DO_AVATAR } from '../../utils/avatar.js'
import { otimizarFoto, textoDoTamanho } from '../../utils/otimizarFoto.js'

// "Foto de perfil" dentro de Meus dados (para morador, comércio e equipe).
// A foto é opcional e entra direto, sem fila (D23). No celular ela vira um quadrado
// de 400 × 400 em WebP antes de subir. Remover apaga o arquivo de verdade (LGPD).
// Recebe a conta e o aviso de que a foto mudou (para o cartão do topo atualizar).
// Devolve a seção.
export default function FotoDePerfil({ conta, onMudou }) {
  const { atualizarConta } = useSessao()
  const campoRef = useRef(null)
  const [trabalhando, setTrabalhando] = useState('') // 'otimizando', 'enviando' ou 'removendo'
  const [resultado, setResultado] = useState({ erro: '', ok: '' })

  // Avisa a página e a sessão de que a foto mudou.
  // Recebe o caminho novo (ou vazio).
  // Não devolve valor.
  function avisar(foto) {
    atualizarConta({ foto })
    onMudou({ foto })
  }

  // Otimiza e envia a foto escolhida.
  // Recebe o evento do campo de arquivo.
  // Não devolve valor.
  async function aoEscolher(evento) {
    const arquivo = evento.target.files?.[0]
    evento.target.value = '' // deixa escolher a mesma foto de novo, se precisar

    if (!arquivo) {
      return
    }

    setResultado({ erro: '', ok: '' })
    setTrabalhando('otimizando')
    const otimizada = await otimizarFoto(arquivo, { ladoMaximo: LADO_DO_AVATAR, quadrado: true })

    if (otimizada.erro) {
      setTrabalhando('')
      setResultado({ erro: otimizada.erro, ok: '' })
      return
    }

    setTrabalhando('enviando')
    const resposta = await trocarFotoDePerfil(otimizada, conta.foto)
    setTrabalhando('')

    if (resposta.erro) {
      setResultado({ erro: resposta.erro, ok: '' })
      return
    }

    avisar(resposta.foto)
    setResultado({ erro: '', ok: `Foto salva (${textoDoTamanho(otimizada.tamanhoOriginal)} → ${textoDoTamanho(otimizada.tamanhoFinal)}).` })
  }

  // Tira a foto e volta para as iniciais.
  // Não recebe argumentos.
  // Não devolve valor.
  async function remover() {
    setResultado({ erro: '', ok: '' })
    setTrabalhando('removendo')
    const resposta = await removerMinhaFoto(conta.foto)
    setTrabalhando('')

    if (resposta.erro) {
      setResultado({ erro: resposta.erro, ok: '' })
      return
    }

    avisar('')
    setResultado({ erro: '', ok: 'Foto removida. Agora aparecem as suas iniciais.' })
  }

  const textoDoBotao = { otimizando: 'Preparando a foto…', enviando: 'Enviando…' }[trabalhando] || (conta.foto ? 'Trocar foto' : 'Colocar foto')

  return (
    <section className="perfil-bloco foto-perfil" aria-labelledby="titulo-foto-perfil">
      <h2 id="titulo-foto-perfil">Foto de perfil</h2>
      <div className="foto-perfil__linha">
        <Avatar nome={conta.nome} foto={conta.foto} className={`perfil-cartao__avatar perfil-cartao__avatar--${conta.papel} foto-perfil__previa`} />
        <div className="foto-perfil__acoes">
          <p className="foto-perfil__ajuda">Opcional. Aparece no seu perfil{conta.papel === 'comercio' ? ' e nos seus anúncios' : ''}. Use uma foto sua ou do seu comércio.</p>
          <input
            ref={campoRef}
            className="foto-perfil__arquivo"
            type="file"
            accept="image/*"
            aria-label="Escolher a foto de perfil"
            onChange={aoEscolher}
          />
          <div className="foto-perfil__botoes">
            <Botao tipo="secundario" onClick={() => campoRef.current?.click()} desabilitado={Boolean(trabalhando)}>{textoDoBotao}</Botao>
            {conta.foto ? (
              <Botao tipo="cancelar" onClick={remover} desabilitado={Boolean(trabalhando)}>
                {trabalhando === 'removendo' ? 'Removendo…' : 'Remover foto'}
              </Botao>
            ) : null}
          </div>
        </div>
      </div>
      <div aria-live="polite">
        {resultado.erro ? <Alerta tipo="erro" titulo="A foto não foi salva">{resultado.erro}</Alerta> : null}
        {resultado.ok ? <Alerta tipo="informacao" titulo="Pronto">{resultado.ok}</Alerta> : null}
      </div>
    </section>
  )
}
