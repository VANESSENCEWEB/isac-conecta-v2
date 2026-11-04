import { useCallback, useId, useRef, useState } from 'react'
import useAcessibilidade from '../hooks/useAcessibilidade.js'
import useFecharAoSair from '../hooks/useFecharAoSair.js'
import { IconeAcessibilidade, OPCOES_ACESSIBILIDADE } from './OpcoesAcessibilidade.jsx'
import './MenuAcessibilidade.css'

// Botão de Acessibilidade do cabeçalho, só no COMPUTADOR (no celular as opções ficam no ☰).
// Mostra o símbolo de acessibilidade; ao clicar, abre um cartão com as três opções
// (Texto maior, Alto contraste e Menos animação), como blocos lado a lado, iguais aos do celular.
// Cada bloco liga e desliga na hora e fica guardado no aparelho (useAcessibilidade).
// Uma bolinha verde no botão avisa que tem alguma opção ligada.
// Fecha com Esc (o foco volta para o botão) ou clicando fora.
// Não recebe propriedades. Devolve o botão com o cartão.
export default function MenuAcessibilidade() {
  const { preferencias, alternar } = useAcessibilidade()
  const [aberto, setAberto] = useState(false)
  const caixaRef = useRef(null)
  const botaoRef = useRef(null)
  const idCartao = useId()
  const algumaLigada = OPCOES_ACESSIBILIDADE.some((opcao) => preferencias[opcao.id])

  // Fecha o cartão. Recebe se o foco deve voltar para o botão (true quando foi pelo Esc).
  const fechar = useCallback((devolverFoco) => {
    setAberto(false)

    if (devolverFoco) {
      botaoRef.current?.focus()
    }
  }, [])

  useFecharAoSair(aberto, caixaRef, fechar)

  return (
    <div className="menu-acess" ref={caixaRef}>
      <button
        ref={botaoRef}
        type="button"
        className="menu-acess__botao"
        aria-label="Acessibilidade"
        aria-haspopup="true"
        aria-expanded={aberto}
        aria-controls={idCartao}
        title="Acessibilidade"
        onClick={() => setAberto((atual) => !atual)}
      >
        <IconeAcessibilidade />
        {algumaLigada ? <span className="menu-acess__ligada" aria-hidden="true" /> : null}
      </button>

      {aberto ? (
        <div className="menu-acess__cartao" id={idCartao} role="group" aria-label="Opções de acessibilidade">
          <p className="menu-acess__titulo">Acessibilidade</p>
          <div className="menu-acess__opcoes">
            {OPCOES_ACESSIBILIDADE.map(({ id, rotulo, Icone }) => (
              <button
                key={id}
                type="button"
                className="menu-acess__opcao"
                aria-pressed={preferencias[id]}
                onClick={() => alternar(id)}
              >
                <span className="menu-acess__icone">
                  <Icone />
                </span>
                {rotulo}
              </button>
            ))}
          </div>
          <p className="menu-acess__dica">Fica guardado neste aparelho.</p>
        </div>
      ) : null}
    </div>
  )
}
