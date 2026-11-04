import { useEffect } from 'react'

// Fecha um submenu quando a pessoa aperta Esc ou clica fora dele.
// Usado pelos menus do cabeçalho do computador (conta e acessibilidade).
// Recebe:
//   • aberto: se o submenu está aberto agora;
//   • caixaRef: a caixa que tem o botão e o submenu (clicar dentro dela não fecha);
//   • fechar(devolverFoco): a função que fecha. Recebe true quando foi pelo Esc,
//     para o foco voltar ao botão (quem usa teclado não se perde).
// Não devolve valor.
export default function useFecharAoSair(aberto, caixaRef, fechar) {
  useEffect(() => {
    if (!aberto) {
      return undefined
    }

    function aoApertarTecla(evento) {
      if (evento.key === 'Escape') {
        fechar(true)
      }
    }

    function aoClicarFora(evento) {
      if (caixaRef.current && !caixaRef.current.contains(evento.target)) {
        fechar(false)
      }
    }

    document.addEventListener('keydown', aoApertarTecla)
    document.addEventListener('mousedown', aoClicarFora)

    return () => {
      document.removeEventListener('keydown', aoApertarTecla)
      document.removeEventListener('mousedown', aoClicarFora)
    }
  }, [aberto, caixaRef, fechar])
}
