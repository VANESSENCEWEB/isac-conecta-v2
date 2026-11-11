import { useCallback, useEffect, useState } from 'react'
import { buscarConfirmacaoDoTelefone } from '../services/telefone.js'

// Hook: o telefone de quem está logado já está confirmado?
// Confere ao abrir a tela e de novo quando a pessoa volta para a aba
// (ela vai ao WhatsApp mandar o código e depois volta para o app).
// Não recebe argumentos.
// Devolve { carregando, confirmado, telefone, erro, conferir }.
//   conferir: função para perguntar ao banco de novo (botão "Já enviei, conferir").
export function useConfirmacaoTelefone() {
  const [estado, setEstado] = useState({ carregando: true, confirmado: false, telefone: '', erro: '' })

  // Pergunta ao banco. useCallback: a mesma função entre uma pintura e outra da tela.
  const conferir = useCallback(async () => {
    setEstado((atual) => ({ ...atual, carregando: true }))
    const resposta = await buscarConfirmacaoDoTelefone()
    setEstado({ carregando: false, ...resposta })
    return resposta
  }, [])

  useEffect(() => {
    let viva = true

    // Primeira conferência, ao abrir a tela.
    buscarConfirmacaoDoTelefone().then((resposta) => {
      if (viva) {
        setEstado({ carregando: false, ...resposta })
      }
    })

    // Quando a aba volta a ficar visível (voltou do WhatsApp), confere de novo.
    function aoVoltarParaAba() {
      if (document.visibilityState === 'visible') {
        buscarConfirmacaoDoTelefone().then((resposta) => {
          if (viva) {
            setEstado({ carregando: false, ...resposta })
          }
        })
      }
    }

    document.addEventListener('visibilitychange', aoVoltarParaAba)
    return () => {
      viva = false
      document.removeEventListener('visibilitychange', aoVoltarParaAba)
    }
  }, [])

  return { ...estado, conferir }
}
