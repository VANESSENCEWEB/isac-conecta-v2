import Botao from '../../components/Botao.jsx'
import { textoDoComprovante } from '../../utils/comercio.js'

// Baixa o comprovante de TESTE como um arquivo .txt (o navegador cria o arquivo na hora,
// nada sai do aparelho). O texto diz claramente que o pagamento é simulado.
// Recebe o destaque (da tabela destaques) e o título do anúncio.
// Não devolve valor.
function baixarComprovante(destaque, titulo) {
  const texto = textoDoComprovante({
    codigo: destaque.codigo_comprovante,
    plano: destaque.plano,
    valor: destaque.valor,
    titulo,
    contratadoEm: destaque.criado_em,
    inicio: destaque.inicio,
    fim: destaque.fim,
  })
  const arquivo = new Blob([texto], { type: 'text/plain;charset=utf-8' })
  const endereco = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = endereco
  link.download = `comprovante-teste-${destaque.codigo_comprovante || 'isac'}.txt`
  link.click()
  URL.revokeObjectURL(endereco)
}

// Botão "Baixar comprovante" (RF26).
// Recebe o destaque e o título do anúncio.
// Devolve o botão, ou nada se o destaque não tiver código.
export function BotaoComprovante({ destaque, titulo }) {
  if (!destaque.codigo_comprovante) {
    return null
  }

  return (
    <Botao tipo="cancelar" onClick={() => baixarComprovante(destaque, titulo)}>
      Baixar comprovante
    </Botao>
  )
}
