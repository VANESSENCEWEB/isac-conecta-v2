import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BotaoComprovante } from './Comprovante.jsx'

// Tela de sucesso depois de "pagar" (simulado), com a comemoração.
// Recebe o contrato devolvido pelo banco, mais o título do anúncio.
// Devolve o cartão.
export default function DestaqueContratado({ contrato }) {
  // O botão de pagar fica lá embaixo: sobe a tela para a pessoa ver o resultado.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <section className="negocio__fim" role="status">
      {/* Confete só de enfeite. */}
      <span className="confete" aria-hidden="true">
        {Array.from({ length: 14 }, (_, numero) => <i key={numero} style={{ '--n': numero }} />)}
      </span>
      <span className="negocio__fim-marca" aria-hidden="true">
        <svg viewBox="0 0 52 52"><path d="M14 27l8 8 16-17" /></svg>
      </span>
      <span className="destaque-item__selo destaque-item__selo--pendente">Em análise</span>
      <h1>Destaque contratado!</h1>
      <p>
        A equipe do ISAC vai conferir o anúncio <strong>{contrato.titulo}</strong>. Aprovado, ele fica {contrato.dias} dias
        no carrossel "Em destaque". Você acompanha em Meu negócio.
      </p>
      <p className="negocio__aviso">Pagamento simulado (ambiente de teste): nenhum valor foi cobrado.</p>
      <div className="destaque-item__acoes">
        <BotaoComprovante
          destaque={{ codigo_comprovante: contrato.codigo, plano: contrato.plano, valor: contrato.valor, criado_em: contrato.criadoEm }}
          titulo={contrato.titulo}
        />
        <Link className="botao botao--destaque" to="/negocio">Ver meus destaques</Link>
      </div>
    </section>
  )
}
