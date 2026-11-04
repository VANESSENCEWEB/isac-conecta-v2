import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Faz cada página nova abrir no começo (e não no meio ou no fim, onde estava a anterior).
// O React Router troca a tela, mas não mexe na rolagem: sem isto, quem toca em
// "Termos de uso" no rodapé da página inicial abre os Termos já lá embaixo.
//
// Duas exceções, de propósito:
//   • link com âncora (ex.: "/#como-funciona"): quem rola até a parte certa é a própria página;
//   • botão Voltar do navegador (tipo "POP"): o navegador devolve a pessoa onde ela estava.
//
// Não recebe propriedades.
// Não desenha nada na tela (devolve null).
export default function RolarParaOTopo() {
  const { pathname, search, hash } = useLocation()
  const tipoDeNavegacao = useNavigationType()

  useEffect(() => {
    if (hash || tipoDeNavegacao === 'POP') {
      return
    }

    // "instant": vai direto ao topo, sem animação (a página acabou de trocar).
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, search, hash, tipoDeNavegacao])

  return null
}
