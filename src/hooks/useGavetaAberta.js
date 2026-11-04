import { useEffect } from 'react'

// Pega todos os elementos que recebem foco (Tab) dentro de um painel.
// Recebe o painel.
// Devolve a lista.
function focaveisDe(painel) {
  return Array.from(painel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])'))
}

// Comportamento de "gaveta aberta", igual no menu lateral e na folha de filtros:
//   • a página de trás não rola;
//   • o foco vai para dentro do painel;
//   • Esc fecha;
//   • o Tab dá a volta dentro do painel (o foco não escapa para a página de trás).
// Recebe: se está aberto, a função que fecha e a referência do painel.
// Não devolve valor.
export default function useGavetaAberta(aberto, onFechar, painelRef) {
  useEffect(() => {
    const painel = painelRef.current

    if (!aberto || !painel) {
      return undefined
    }

    const rolagemAntes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    focaveisDe(painel)[0]?.focus()

    // Esc fecha; Tab dá a volta dentro do painel.
    function aoApertarTecla(evento) {
      if (evento.key === 'Escape') {
        onFechar()
        return
      }

      if (evento.key !== 'Tab') {
        return
      }

      const focaveis = focaveisDe(painel)
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]

      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primeiro.focus()
      }
    }

    document.addEventListener('keydown', aoApertarTecla)

    return () => {
      document.body.style.overflow = rolagemAntes
      document.removeEventListener('keydown', aoApertarTecla)
    }
  }, [aberto, onFechar, painelRef])
}
