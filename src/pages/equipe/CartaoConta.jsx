import { Link } from 'react-router-dom'
import Alerta from '../../components/Alerta.jsx'
import Avatar from '../../components/Avatar.jsx'
import Botao from '../../components/Botao.jsx'
import { IconeConversa } from '../../components/Icones.jsx'
import { linkDoAviso, textoDaSuspensao } from '../../utils/contas.js'
import { mascararWhatsapp } from '../../utils/rascunhoAnuncio.js'
import FolhaSuspensao from './FolhaSuspensao.jsx'
import SenhaProvisoria from './SenhaProvisoria.jsx'

const NOMES_DOS_PAPEIS = { morador: 'Morador', comercio: 'Comércio', moderador: 'Equipe ISAC' }

// Escreve "desde out/2026".
// Recebe a data em texto (ISO).
// Devolve o texto.
function desde(dataIso) {
  return new Date(dataIso).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace(' de ', '/').replace('.', '')
}

// O card de uma conta: dados, situação e as ações da equipe.
// Recebe a conta, se o nome vira link, se a folha está aberta, se está salvando, o erro e as ações.
// Devolve o item da lista.
export default function CartaoConta({ conta, comLink = true, folhaAberta, enviando, erroServidor, onAbrirSuspender, onSuspender, onReativar, onRemoverFoto, onCancelar }) {
  const aviso = linkDoAviso(conta.telefone, conta.nome)
  const daEquipe = conta.papel === 'moderador'

  return (
    <li className={conta.suspensa ? 'cartao-conta cartao-conta--suspensa' : 'cartao-conta'}>
      <div className="fila__topo">
        <span className={`cartao-conta__papel cartao-conta__papel--${conta.papel}`}>{NOMES_DOS_PAPEIS[conta.papel] || conta.papel}</span>
        <span className="fila__tempo">desde {desde(conta.desde)}</span>
      </div>
      <div className="cartao-conta__quem">
        <Avatar nome={conta.nome} foto={conta.foto} className="cartao-conta__avatar" />
        <h2 className="fila__titulo">
          {/* O nome abre a página da conta (dados e anúncios), quando o card está na lista. */}
          {comLink ? <Link to={`/equipe/usuarios/${conta.id}`}>{conta.nome}</Link> : conta.nome}
          {conta.verificado ? <span className="cartao-conta__verificado"> · Verificado</span> : null}
        </h2>
      </div>
      <p className="fila__linha">
        {conta.bairro || 'Sem bairro'} · {mascararWhatsapp(conta.telefone) || 'sem telefone'} · {conta.anuncios === 1 ? '1 anúncio' : `${conta.anuncios} anúncios`}
      </p>

      {/* WhatsApp confirmado (D24). null = o banco ainda não tem a 017: não mostra nada. */}
      {conta.telefoneConfirmado === null || conta.telefoneConfirmado === undefined ? null : (
        <p className={`cartao-conta__whatsapp cartao-conta__whatsapp--${conta.telefoneConfirmado ? 'sim' : 'nao'}`}>
          <IconeConversa />
          {conta.telefoneConfirmado ? 'WhatsApp confirmado' : 'WhatsApp ainda não confirmado: não pode publicar'}
        </p>
      )}

      {conta.suspensa ? (
        <p className="fila__aviso fila__aviso--golpe">
          <span>
            <strong>Suspensa {textoDaSuspensao(conta.suspensoAte)}.</strong> {conta.motivoSuspensao}
          </span>
        </p>
      ) : null}

      {folhaAberta ? (
        <FolhaSuspensao
          nome={conta.nome}
          enviando={enviando}
          erroServidor={erroServidor}
          onConfirmar={onSuspender}
          onCancelar={onCancelar}
        />
      ) : (
        <div className="analise__decisoes">
          {aviso ? (
            <a className="botao botao--secundario" href={aviso} target="_blank" rel="noopener noreferrer" aria-label="Avisar no WhatsApp">
              Avisar
            </a>
          ) : null}
          {conta.foto ? (
            <Botao tipo="perigo-contorno" onClick={onRemoverFoto} desabilitado={enviando}>Remover foto</Botao>
          ) : null}
          {daEquipe ? null : conta.suspensa ? (
            <Botao tipo="destaque" onClick={onReativar} desabilitado={enviando} rotuloAcessivel="Reativar conta">{enviando ? 'Salvando…' : 'Reativar'}</Botao>
          ) : (
            <Botao tipo="perigo-contorno" onClick={onAbrirSuspender} desabilitado={enviando}>Suspender</Botao>
          )}
        </div>
      )}

      {/* Para quem perdeu a senha e o código de recuperação (D25, camada 2). Some para a equipe. */}
      {folhaAberta ? null : <SenhaProvisoria conta={conta} />}

      {!folhaAberta && erroServidor ? (
        <Alerta tipo="erro" titulo="Não deu certo">{erroServidor}</Alerta>
      ) : null}
    </li>
  )
}
