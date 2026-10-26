import { useEffect, useState } from 'react'
import { slugsDasCategoriasLigadas } from '../services/categorias.js'

// Guarda a resposta enquanto o app está aberto: as telas não perguntam ao banco toda hora.
let pedido = null

// Pede ao banco (uma vez) quais categorias estão ligadas.
// Não recebe argumentos.
// Devolve a promessa com a lista de slugs (ou null se não deu para ler).
function buscarUmaVez() {
  if (!pedido) {
    pedido = slugsDasCategoriasLigadas().then((slugs) => {
      // Se falhou, tenta de novo na próxima tela.
      if (!slugs) {
        pedido = null
      }

      return slugs
    })
  }

  return pedido
}

// Esquece a resposta guardada (a tela Categorias chama depois de mudar algo).
// Não recebe argumentos.
// Não devolve valor.
export function esquecerCategoriasLigadas() {
  pedido = null
}

// Hook com os slugs das categorias ligadas, na ordem da vitrine.
// Não recebe argumentos.
// Devolve a lista de slugs, ou null enquanto carrega (ou se o banco não respondeu).
export function useCategoriasLigadas() {
  const [slugs, setSlugs] = useState(null)

  useEffect(() => {
    let viva = true

    buscarUmaVez().then((resposta) => {
      if (viva) {
        setSlugs(resposta)
      }
    })

    return () => {
      viva = false
    }
  }, [])

  return slugs
}
