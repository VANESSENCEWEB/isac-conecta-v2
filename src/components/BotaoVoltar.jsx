import { useNavigate } from 'react-router-dom'
import { IconeVoltar } from './Icones.jsx'
import './BotaoVoltar.css'

// Botão "Voltar" do topo das telas internas (heurística: a pessoa sempre sabe como sair).
// Volta para a tela anterior. Se a pessoa abriu o link direto (não há tela anterior
// dentro do app), vai para o destino seguro, por exemplo o Perfil.
// Recebe o destino seguro e o texto (opcional).
// Devolve o botão.
export default function BotaoVoltar({ destino = '/perfil', texto = 'Voltar' }) {
  const navigate = useNavigate()

  // Decide para onde voltar.
  // Não recebe argumentos.
  // Não devolve valor.
  function voltar() {
    // O React Router guarda a posição na história em "idx": 0 = primeira tela aberta.
    const posicao = window.history.state?.idx ?? 0

    if (posicao > 0) {
      navigate(-1)
      return
    }

    navigate(destino)
  }

  return (
    <button type="button" className="botao-voltar" onClick={voltar}>
      <IconeVoltar />
      {texto}
    </button>
  )
}
