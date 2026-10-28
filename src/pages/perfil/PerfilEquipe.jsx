import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import { IconeAviso, IconeCasa, IconeEscudo, IconeRelogio, IconeSair, IconeSeta } from '../../components/Icones.jsx'
import { listarFila } from '../../services/moderacao.js'
import { mesEAno } from '../../utils/converterAnuncio.js'
import { iniciais } from '../../utils/iniciais.js'
import AbaDados from './AbaDados.jsx'
import AbaSenha from './AbaSenha.jsx'
import { AREAS_DA_EQUIPE, CONTA_DA_EQUIPE } from './itensDoPerfil.js'

const TITULOS_DAS_ABAS = { resumo: 'Resumo', dados: 'Meus dados', senha: 'Trocar senha' }

// O menu da lateral (só no computador): Resumo, as áreas da equipe e "Minha conta" com o Sair.
// Recebe a aba aberta, a troca de aba, o sair e se está saindo.
// Devolve a navegação.
function MenuDaEquipe({ aba, onAba, onSair, saindo }) {
  // Monta um botão de aba (Resumo, Meus dados, Trocar senha).
  // Recebe o item.
  // Devolve o botão.
  function botaoDeAba(item) {
    const ativo = aba === item.aba

    return (
      <li key={item.id}>
        <button
          type="button"
          className={ativo ? 'equipe-menu__item equipe-menu__item--ativo' : 'equipe-menu__item'}
          aria-current={ativo ? 'page' : undefined}
          onClick={() => onAba(item.aba)}
        >
          <item.Icone />
          <span>{item.rotulo}</span>
        </button>
      </li>
    )
  }

  return (
    <nav className="equipe-menu" aria-label="Menu do perfil">
      <ul>{botaoDeAba({ id: 'resumo', rotulo: 'Resumo', Icone: IconeCasa, aba: 'resumo' })}</ul>

      <p className="equipe-menu__grupo">Equipe ISAC</p>
      <ul>
        {AREAS_DA_EQUIPE.filter((item) => item.noMenu).map((item) => (
          <li key={item.id}>
            <Link className="equipe-menu__item" to={item.para}>
              <item.Icone />
              <span>{item.rotulo}</span>
            </Link>
          </li>
        ))}
      </ul>

      <hr className="equipe-menu__divisoria" />

      <p className="equipe-menu__grupo">Minha conta</p>
      <ul>
        {CONTA_DA_EQUIPE.map(botaoDeAba)}
        <li>
          <button type="button" className="equipe-menu__item equipe-menu__item--sair" onClick={onSair} disabled={saindo}>
            <IconeSair />
            <span>{saindo ? 'Saindo…' : 'Sair'}</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}

// O cartão de quem é da equipe: avatar (iniciais), selo "Equipe ISAC", nome, bairro e desde quando.
// Recebe a conta.
// Devolve o cartão.
function CartaoDaEquipe({ conta }) {
  return (
    <section className="equipe-cartao" aria-label="Sua conta">
      <span className="equipe-cartao__avatar" aria-hidden="true">{iniciais(conta.nome || 'Equipe')}</span>
      <div className="equipe-cartao__texto">
        <span className="equipe-cartao__selo">
          <IconeEscudo />
          Equipe ISAC
        </span>
        <h2>{conta.nome || 'Sua conta'}</h2>
        <p>
          {conta.bairro || 'Bairro não informado'}
          {conta.desde ? ` · no app desde ${mesEAno(conta.desde)}` : ''}
        </p>
      </div>
    </section>
  )
}

// O cartão da fila: quantos anúncios esperam e quantos têm alerta da IA, e o "Abrir a fila".
// Não recebe propriedades.
// Devolve o cartão.
function CartaoDaFila() {
  const [fila, setFila] = useState(null)

  // Busca a fila quando o cartão aparece.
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
    <section className="equipe-fila" aria-labelledby="titulo-fila-resumo">
      <h3 id="titulo-fila-resumo">
        <IconeEscudo />
        Fila de moderação
      </h3>
      <div className="equipe-fila__numeros" aria-busy={fila === null}>
        <p className="equipe-fila__numero">
          <span className="equipe-fila__valor">
            <strong>{fila ? fila.length : '…'}</strong>
            <span className="equipe-fila__icone equipe-fila__icone--espera"><IconeRelogio /></span>
          </span>
          <span>Esperando na fila</span>
        </p>
        <p className="equipe-fila__numero">
          <span className="equipe-fila__valor">
            <strong>{fila ? comAlerta : '…'}</strong>
            <span className="equipe-fila__icone equipe-fila__icone--alerta"><IconeAviso /></span>
          </span>
          <span>Com alerta da IA</span>
        </p>
      </div>
      <Link className="botao botao--destaque equipe-fila__botao" to="/equipe/fila">
        Abrir a fila
        <IconeSeta />
      </Link>
    </section>
  )
}

// Os atalhos da equipe: no computador, cards em duas colunas; no celular, uma lista.
// Não recebe propriedades.
// Devolve a seção.
function AtalhosDaEquipe() {
  return (
    <section className="equipe-atalhos" aria-labelledby="titulo-atalhos-equipe">
      <h2 id="titulo-atalhos-equipe">Atalhos da equipe</h2>
      <ul>
        {AREAS_DA_EQUIPE.filter((item) => item.atalho).map((item) => (
          <li key={item.id}>
            <Link className="equipe-atalho" to={item.para}>
              <span className="equipe-atalho__icone"><item.Icone /></span>
              <span className="equipe-atalho__texto">
                <strong>{item.rotulo}</strong>
                <span>{item.frase}</span>
              </span>
              <span className="equipe-atalho__seta"><IconeSeta /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// "Minha conta" no celular (no computador ela fica na lateral): Meus dados, Trocar senha e Sair.
// Recebe a troca de aba, o sair e se está saindo.
// Devolve a seção.
function MinhaContaNoCelular({ onAba, onSair, saindo }) {
  return (
    <section className="equipe-atalhos equipe-atalhos--conta" aria-labelledby="titulo-minha-conta">
      <h2 id="titulo-minha-conta">Minha conta</h2>
      <ul>
        {CONTA_DA_EQUIPE.map((item) => (
          <li key={item.id}>
            <button type="button" className="equipe-atalho" onClick={() => onAba(item.aba)}>
              <span className="equipe-atalho__icone"><item.Icone /></span>
              <span className="equipe-atalho__texto"><strong>{item.rotulo}</strong></span>
              <span className="equipe-atalho__seta"><IconeSeta /></span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="equipe-atalho equipe-atalho--sair" onClick={onSair} disabled={saindo}>
            <span className="equipe-atalho__icone"><IconeSair /></span>
            <span className="equipe-atalho__texto"><strong>{saindo ? 'Saindo…' : 'Sair'}</strong></span>
          </button>
        </li>
      </ul>
    </section>
  )
}

// Perfil da equipe do ISAC (redesign do Figma "Perfil da equipe", celular e computador).
// Computador: título e menu na lateral (com Sair); Resumo à direita, com o cartão, a fila e os atalhos.
// Celular: sem a lateral; o Resumo traz os atalhos e "Minha conta" (com Sair) no fim.
// Recebe a conta, a aba aberta, a troca de aba, o sair, se está saindo, o erro do sair e o salvar dos dados.
// Devolve a página.
export default function PerfilEquipe({ conta, aba, onAba, onSair, saindo, erroSair, onSalvouDados }) {
  return (
    <div className="equipe-perfil">
      <h1 className="equipe-perfil__titulo">Perfil</h1>

      <aside className="equipe-perfil__lateral">
        <MenuDaEquipe aba={aba} onAba={onAba} onSair={onSair} saindo={saindo} />
      </aside>

      <div className="equipe-perfil__conteudo">
        {aba !== 'resumo' ? (
          <button type="button" className="equipe-perfil__voltar" onClick={() => onAba('resumo')}>
            <IconeSeta direcao="esquerda" />
            Voltar ao resumo
          </button>
        ) : null}

        <h2 className={aba === 'resumo' ? 'equipe-perfil__secao equipe-perfil__secao--resumo' : 'equipe-perfil__secao'}>
          {TITULOS_DAS_ABAS[aba]}
        </h2>

        {erroSair ? <Alerta tipo="erro" titulo="Não deu para sair">{erroSair}</Alerta> : null}

        {aba === 'resumo' ? (
          <>
            <CartaoDaEquipe conta={conta} />
            <CartaoDaFila />
            <AtalhosDaEquipe />
            <MinhaContaNoCelular onAba={onAba} onSair={onSair} saindo={saindo} />
          </>
        ) : null}

        {aba === 'dados' ? <AbaDados conta={conta} onSalvou={onSalvouDados} /> : null}
        {aba === 'senha' ? <AbaSenha /> : null}
      </div>
    </div>
  )
}
