import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Botao from '../components/Botao.jsx'
import { Campo, CampoSenha } from '../components/Campo.jsx'
import CascaPagina from '../components/CascaPagina.jsx'
import { IconeCadeado, IconeCoracao, IconeEscudo, IconeEstrela, IconeMais } from '../components/Icones.jsx'
import CodigoDeRecuperacao from '../components/CodigoDeRecuperacao.jsx'
import { cadastrar, gerarCodigoDeRecuperacao } from '../services/auth.js'
import { marcarCadastroEmAndamento } from '../utils/cadastroEmAndamento.js'
import {
  cadastroEstaValido,
  digitosDoTelefone,
  erroDaConfirmacao,
  erroDoBairro,
  erroDoNome,
  erroDoTelefone,
  formatarNome,
  limparNome,
  mascararTelefone,
  regrasDaSenha,
  senhasIguais,
} from '../utils/validarCadastro.js'
import './Conta.css'
import PainelConta from './conta/PainelConta.jsx'
import { ITENS_ANOTAR_CODIGO } from './conta/itensDosPaineis.js'
import { destinoSeguro, linkComVolta } from '../utils/destinoSeguro.js'

// O que a pessoa ganha criando a conta (painel verde, só no computador).
const VANTAGENS = [
  {
    Icone: IconeMais,
    titulo: 'Anuncie de graça.',
    texto: 'Produtos, serviços, vagas e eventos para o bairro inteiro, sem pagar nada.',
  },
  {
    Icone: IconeEstrela,
    titulo: 'A IA monta o anúncio.',
    texto: 'Cole o texto que você já manda no WhatsApp e confira antes de publicar.',
  },
  {
    Icone: IconeCoracao,
    titulo: 'Guarde o que gostou.',
    texto: 'Salve anúncios da vitrine para achar de novo quando quiser.',
  },
  {
    Icone: IconeEscudo,
    titulo: 'Conferido pela equipe.',
    texto: 'Todo anúncio passa pelo ISAC antes de aparecer na vitrine.',
  },
]

const ITENS_SENHA = [
  { id: 'caracteres', texto: '8 caracteres' },
  { id: 'letra', texto: 'uma letra' },
  { id: 'numero', texto: 'um número' },
]

// Lista ao vivo do que a senha já cumpre.
// Recebe a senha digitada.
// Devolve os três itens, cinza ou verdes.
function ChecklistSenha({ senha }) {
  const regras = regrasDaSenha(senha)

  return (
    <ul className="conta__regras" aria-live="polite">
      {ITENS_SENHA.map((item) => {
        const pronto = regras[item.id]

        return (
          <li key={item.id} className={pronto ? 'conta__regra conta__regra--ok' : 'conta__regra'}>
            {pronto ? `✓ ${item.texto}` : item.texto}
          </li>
        )
      })}
    </ul>
  )
}

// Tela para criar a conta com nome, telefone, bairro e senha.
// Não recebe propriedades.
// Devolve o formulário. Se der certo, abre a vitrine já logada.
export default function Cadastro() {
  const navigate = useNavigate()
  // Quem veio de um convite volta para ele depois de entrar (só caminhos do próprio site).
  const [parametros] = useSearchParams()
  const voltar = destinoSeguro(parametros.get('voltar'))
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [bairro, setBairro] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [aceitou, setAceitou] = useState(false)
  const [tocados, setTocados] = useState({})
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [erroServidor, setErroServidor] = useState('')
  const [enviando, setEnviando] = useState(false)
  // Depois de criar a conta, a tela troca o formulário pelo código de recuperação.
  const [contaCriada, setContaCriada] = useState(false)
  const [codigoNovo, setCodigoNovo] = useState('')
  const [erroCodigo, setErroCodigo] = useState('')
  const [anotou, setAnotou] = useState(false)

  // Ao sair desta tela, o aviso de "cadastro em andamento" sempre desliga.
  useEffect(() => () => marcarCadastroEmAndamento(false), [])

  const podeCriar = cadastroEstaValido({
    nome,
    telefone,
    bairro,
    senha,
    confirmacao,
    aceitou,
  })

  // Marca que a pessoa já saiu daquele campo, para o erro poder aparecer.
  // Recebe o nome do campo.
  // Não devolve valor.
  function marcarTocado(campo) {
    setTocados((atual) => ({ ...atual, [campo]: true }))
  }

  // Decide se o erro daquele campo já pode ser lido.
  // Recebe o nome do campo.
  // Devolve true depois que a pessoa saiu dele ou tentou enviar.
  function mostrarErro(campo) {
    return Boolean(tocados[campo] || tentouEnviar)
  }

  // Guarda o nome sem número e sem formatar no meio da digitação.
  // Recebe o texto do campo.
  // Não devolve valor.
  function aoMudarNome(valor) {
    setNome(limparNome(valor))
    setErroServidor('')
  }

  // Arruma a caixa do nome quando a pessoa deixa o campo.
  // Não recebe argumentos.
  // Não devolve valor.
  function aoSairDoNome() {
    setNome(formatarNome(nome))
    marcarTocado('nome')
  }

  // Aplica a máscara do celular a cada número digitado.
  // Recebe o texto do campo.
  // Não devolve valor.
  function aoMudarTelefone(valor) {
    setTelefone(mascararTelefone(valor))
    setErroServidor('')
  }

  // Cria a conta. O gatilho do banco grava o perfil sozinho.
  // Recebe o envio do formulário.
  // Não devolve valor.
  async function aoEnviar(evento) {
    evento.preventDefault()
    const nomeFormatado = formatarNome(nome)
    setNome(nomeFormatado)
    setTentouEnviar(true)

    if (
      !cadastroEstaValido({
        nome: nomeFormatado,
        telefone,
        bairro,
        senha,
        confirmacao,
        aceitou,
      })
    ) {
      return
    }

    setEnviando(true)
    setErroServidor('')
    // A conta nasce já logada; este aviso segura a pessoa aqui até ela anotar o código.
    marcarCadastroEmAndamento(true)
    const resultado = await cadastrar({
      nome: nomeFormatado,
      telefone: digitosDoTelefone(telefone),
      bairro: bairro.trim(),
      senha,
    })

    if (resultado.erro) {
      marcarCadastroEmAndamento(false)
      setEnviando(false)
      setErroServidor(resultado.erro)
      return
    }

    // Conta criada: gera o código de recuperação (aparece só esta vez).
    // Se falhar, a pessoa segue e gera depois em Perfil → Meus dados.
    const codigo = await gerarCodigoDeRecuperacao()
    setEnviando(false)
    setCodigoNovo(codigo.codigo)
    setErroCodigo(codigo.erro)
    setContaCriada(true)
  }

  // Termina o cadastro depois que a pessoa anotou o código.
  // Não recebe argumentos.
  // Não devolve valor. Abre a vitrine (ou o convite de onde a pessoa veio).
  function continuar() {
    marcarCadastroEmAndamento(false)
    navigate(voltar)
  }

  const erroNome = mostrarErro('nome') ? erroDoNome(nome) : ''
  const erroTelefone = mostrarErro('telefone') ? erroDoTelefone(telefone) : ''
  const erroBairro = mostrarErro('bairro') ? erroDoBairro(bairro) : ''
  const erroConfirmacao = mostrarErro('confirmacao') ? erroDaConfirmacao(senha, confirmacao) : ''
  const erroTermos = mostrarErro('termos') && !aceitou ? 'É preciso aceitar os Termos de uso.' : ''
  const iguais = senhasIguais(senha, confirmacao)

  if (contaCriada) {
    return (
      <CascaPagina>
        {/* No computador: código à esquerda e painel verde à direita, como no cadastro. */}
        <main className="conta conta--duas-colunas conta--codigo">
          <div className="conta__coluna">
            <header className="conta__faixa">
              <p className="conta__olho">CONTA CRIADA</p>
              <h1>Anote seu código</h1>
              <p className="conta__resumo">Ele salva você se esquecer a senha.</p>
            </header>

            <div className="conta__formulario">
              {codigoNovo ? (
                <>
                  <CodigoDeRecuperacao codigo={codigoNovo} />

                  <div className="conta__aceite">
                    <input
                      id="anotei"
                      type="checkbox"
                      checked={anotou}
                      onChange={(evento) => setAnotou(evento.target.checked)}
                    />
                    <label htmlFor="anotei">Já anotei meu código em um lugar seguro.</label>
                  </div>
                </>
              ) : (
                <Alerta tipo="atencao" titulo="Não deu para gerar o código agora">
                  {erroCodigo} Sua conta já está pronta. Gere o código depois em Perfil, na aba Meus dados.
                </Alerta>
              )}

              <Botao
                tipo="primario"
                icone
                className="botao--largo"
                desabilitado={Boolean(codigoNovo) && !anotou}
                onClick={continuar}
              >
                Continuar
              </Botao>
            </div>
          </div>

          <PainelConta
            olho="Antes de continuar"
            titulo="Anote o código. Ele só aparece agora."
            itens={ITENS_ANOTAR_CODIGO}
            rodape="Anote num papel ou no bloco de notas do celular."
            IconeRodape={IconeCadeado}
          />
        </main>
      </CascaPagina>
    )
  }

  return (
    <CascaPagina>
      {/* "conta--duas-colunas": no computador, formulário à esquerda e painel verde à direita.
          No celular continua igual: faixa verde com o título e o formulário embaixo. */}
      <main className="conta conta--duas-colunas conta--cadastro">
        <div className="conta__coluna">
          <header className="conta__faixa">
            <p className="conta__olho">FAÇA PARTE DA COMUNIDADE</p>
            <h1>Crie sua conta grátis</h1>
            <p className="conta__resumo">Publique para o bairro e acompanhe seus anúncios.</p>
          </header>

          <form className="conta__formulario" onSubmit={aoEnviar} noValidate>
            {erroServidor ? (
              <Alerta tipo="erro" titulo="Não deu para criar a conta">
                {erroServidor}
              </Alerta>
            ) : null}

            {/* Nome e telefone lado a lado no computador (no celular, um embaixo do outro). */}
            <div className="conta__par">
              <Campo
                id="nome"
                rotulo="Nome completo"
                valor={nome}
                onChange={aoMudarNome}
                onBlur={aoSairDoNome}
                placeholder="Seu nome completo"
                autoComplete="name"
                erro={erroNome}
              />

              <Campo
                id="telefone"
                rotulo="Telefone com DDD"
                tipo="tel"
                valor={telefone}
                onChange={aoMudarTelefone}
                onBlur={() => marcarTocado('telefone')}
                placeholder="(81) 9 9999-9999"
                ajuda="Você vai usar este telefone para entrar."
                autoComplete="tel"
                inputMode="numeric"
                erro={erroTelefone}
              />
            </div>

            <Campo
              id="bairro"
              rotulo="Bairro"
              valor={bairro}
              onChange={(valor) => {
                setBairro(valor)
                setErroServidor('')
              }}
              onBlur={() => marcarTocado('bairro')}
              placeholder="Seu bairro"
              ajuda="O bairro aparece no seu perfil e ajuda a vizinhança a te encontrar."
              maxLength={60}
              erro={erroBairro}
            />

            {/* Senha e confirmação lado a lado no computador. */}
            <div className="conta__par">
              <CampoSenha
                id="senha"
                rotulo="Senha"
                valor={senha}
                onChange={(valor) => {
                  setSenha(valor)
                  setErroServidor('')
                }}
                onBlur={() => marcarTocado('senha')}
                placeholder="Crie uma senha"
                autoComplete="new-password"
                extra={<ChecklistSenha senha={senha} />}
              />

              <CampoSenha
                id="confirmacao"
                rotulo="Confirmar senha"
                valor={confirmacao}
                onChange={(valor) => {
                  setConfirmacao(valor)
                  setErroServidor('')
                }}
                onBlur={() => marcarTocado('confirmacao')}
                placeholder="Repita a senha"
                autoComplete="new-password"
                erro={iguais ? '' : erroConfirmacao}
                extra={
                  <p className="conta__iguais" aria-live="polite">
                    {iguais ? 'As senhas são iguais ✓' : ''}
                  </p>
                }
              />
            </div>

            <aside className="conta__responsabilidade">
              <p>
                Este é um espaço comunitário do Instituto Social e Ambiental do Cabo. Os anúncios são de
                responsabilidade exclusiva de quem publica.
              </p>
            </aside>

            <div className="conta__aceite">
              <input
                id="termos"
                type="checkbox"
                checked={aceitou}
                aria-invalid={erroTermos ? 'true' : undefined}
                aria-describedby={erroTermos ? 'termos-erro' : undefined}
                onBlur={() => marcarTocado('termos')}
                onChange={(evento) => setAceitou(evento.target.checked)}
              />
              <label htmlFor="termos">
                Li e aceito os <Link to="/termos">Termos de uso</Link> e a{' '}
                <Link to="/privacidade">Política de privacidade</Link>.
              </label>
            </div>
            {erroTermos ? (
              <p className="campo__erro" id="termos-erro">
                {erroTermos}
              </p>
            ) : null}

            <Botao tipo="primario" icone className="botao--largo" type="submit" desabilitado={!podeCriar || enviando}>
              {enviando ? 'Criando conta…' : 'Criar conta'}
            </Botao>

            <aside className="conta__cadeado">
              <IconeCadeado />
              <p>
                Seu telefone não aparece para ninguém: ele só vira o botão de WhatsApp nos seus anúncios. Guardamos
                apenas nome, telefone e bairro. <Link to="/privacidade">Política de privacidade</Link>
              </p>
            </aside>

            <p className="conta__troca">
              Já tem conta? <Link to={linkComVolta('/entrar', voltar)}>Entrar</Link>
            </p>
          </form>
        </div>

        <PainelConta
          olho="Por que criar a conta"
          titulo="O seu lugar na vitrine do bairro."
          itens={VANTAGENS}
          rodape="Sem e-mail e sem CPF: só nome, telefone, bairro e senha."
          IconeRodape={IconeCadeado}
        />
      </main>
    </CascaPagina>
  )
}
