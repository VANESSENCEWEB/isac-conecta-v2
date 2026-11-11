import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Botao from '../../components/Botao.jsx'
import { Campo, CampoSenha } from '../../components/Campo.jsx'
import CascaPagina from '../../components/CascaPagina.jsx'
import { IconeBandeira, IconeEscudo, IconeFila, IconePainel, IconeVerificado } from '../../components/Icones.jsx'
import { entrarDaEquipe } from '../../services/moderacao.js'
import { digitosDoTelefone, erroDoTelefone, mascararTelefone } from '../../utils/validarCadastro.js'
import '../Conta.css'
import PainelConta from '../conta/PainelConta.jsx'

// O que a equipe faz na área de moderação (painel escuro, só no computador).
const TAREFAS_DA_EQUIPE = [
  {
    Icone: IconeFila,
    titulo: 'Fila de moderação.',
    texto: 'Aprove, recuse ou peça ajuste, sempre com o motivo para quem anunciou.',
  },
  {
    Icone: IconeBandeira,
    titulo: 'Denúncias.',
    texto: 'Veja o que a vizinhança denunciou e decida se o anúncio continua no ar.',
  },
  {
    Icone: IconeVerificado,
    titulo: 'Selos e destaques.',
    texto: 'Confira os pedidos de selo e os destaques dos comércios.',
  },
  {
    Icone: IconePainel,
    titulo: 'Painel de impacto.',
    texto: 'Acompanhe os anúncios e a receita rumo à meta do ISAC.',
  },
]

// Entrada da equipe do ISAC (RF30).
// É o mesmo telefone e senha de sempre, mas só deixa entrar quem tem o papel "moderador".
// Não recebe propriedades.
// Devolve o formulário. Se der certo, abre a fila de moderação.
export default function EntrarEquipe() {
  const navigate = useNavigate()
  const [telefone, setTelefone] = useState('')
  const [senha, setSenha] = useState('')
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [erroServidor, setErroServidor] = useState('')
  const [enviando, setEnviando] = useState(false)

  const erroTelefone = tentouEnviar ? erroDoTelefone(telefone) : ''
  const erroSenha = tentouEnviar && !senha ? 'Digite a senha.' : ''
  const podeEntrar = erroDoTelefone(telefone) === '' && senha.length > 0

  // Confere os campos, entra e verifica se a conta é da equipe.
  // Recebe o envio do formulário.
  // Não devolve valor.
  async function aoEnviar(evento) {
    evento.preventDefault()
    setTentouEnviar(true)

    if (!podeEntrar) {
      return
    }

    setEnviando(true)
    setErroServidor('')
    const resultado = await entrarDaEquipe({
      telefone: digitosDoTelefone(telefone),
      senha,
    })
    setEnviando(false)

    if (resultado.erro) {
      setErroServidor(resultado.erro)
      return
    }

    navigate('/equipe/fila')
  }

  return (
    <CascaPagina>
      {/* No computador: formulário à esquerda e o painel escuro da equipe à direita. */}
      <main className="conta conta--duas-colunas conta--equipe">
        <div className="conta__coluna">
          <header className="conta__faixa">
            <p className="conta__olho">EQUIPE ISAC</p>
            <h1>Entrar na moderação</h1>
            <p className="conta__resumo">Área só para a equipe do Instituto que aprova os anúncios.</p>
          </header>

          <form className="conta__formulario" onSubmit={aoEnviar} noValidate>
            {erroServidor ? (
              <Alerta tipo="erro" titulo="Não deu para entrar">
                {erroServidor}
              </Alerta>
            ) : null}

            <Campo
              id="telefone"
              rotulo="Telefone com DDD"
              tipo="tel"
              valor={telefone}
              onChange={(valor) => {
                setTelefone(mascararTelefone(valor))
                setErroServidor('')
              }}
              placeholder="(81) 9 9999-9999"
              autoComplete="tel"
              inputMode="numeric"
              erro={erroTelefone}
            />

            <CampoSenha
              id="senha"
              rotulo="Senha"
              valor={senha}
              onChange={(valor) => {
                setSenha(valor)
                setErroServidor('')
              }}
              placeholder="Sua senha"
              autoComplete="current-password"
              erro={erroSenha}
            />

            <Botao tipo="primario" icone className="botao--largo" type="submit" desabilitado={enviando}>
              {enviando ? 'Entrando…' : 'Entrar na moderação'}
            </Botao>

            <p className="conta__troca">
              Não é da equipe? <Link to="/entrar">Entrada comum</Link>
            </p>

            {/* No computador este aviso vai para o painel da direita (Conta.css esconde aqui). */}
            <aside className="conta__nota conta__nota--so-celular">
              <IconeEscudo />
              <p>
                <strong>Acesso da equipe</strong>
                Para virar moderador, a diretoria do ISAC muda o papel da conta no banco. Ninguém vira moderador pelo
                app.
              </p>
            </aside>
          </form>
        </div>

        <PainelConta
          tom="escuro"
          olho="Área da equipe ISAC"
          titulo="Quem cuida da vitrine do bairro."
          itens={TAREFAS_DA_EQUIPE}
          rodape="Só entra quem tem o papel de moderador. Ninguém vira moderador pelo app: quem muda o papel é a diretoria do ISAC."
          IconeRodape={IconeEscudo}
        />
      </main>
    </CascaPagina>
  )
}
