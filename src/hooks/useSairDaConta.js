import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sair } from '../services/auth.js'

// Sai da conta e leva a pessoa para o início. Usado pelo menu ☰ e pelo rodapé.
// Recebe, se quiser, uma função para rodar depois de sair (ex.: fechar o menu).
// Devolve { saindo, aoSair, erro }: saindo = está saindo agora; aoSair = função do botão;
// erro = frase quando não deu para sair (o botão continua disponível para tentar de novo).
export default function useSairDaConta(depois) {
  const navigate = useNavigate()
  const [saindo, setSaindo] = useState(false)
  const [erro, setErro] = useState('')

  async function aoSair() {
    if (saindo) {
      return
    }

    setSaindo(true)
    setErro('')
    const falha = await sair()
    setSaindo(false)

    if (falha) {
      setErro(typeof falha === 'string' ? falha : 'Não deu para sair agora. Tente de novo.')
      return
    }

    depois?.()
    navigate('/')
  }

  return { saindo, aoSair, erro }
}
