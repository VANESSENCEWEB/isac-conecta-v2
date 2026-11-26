import { useState } from 'react'
import Botao from '../../components/Botao.jsx'
import { codigoPixDeTeste } from '../../utils/comercio.js'

// Diz se o quadradinho (linha, coluna) do desenho fica pintado.
// Recebe a posição numa grade de 21 × 21.
// Devolve true ou false. É só enfeite: não forma um QR de verdade.
function quadradoPintado(linha, coluna) {
  const canto = (linha < 7 && coluna < 7) || (linha < 7 && coluna > 13) || (linha > 13 && coluna < 7)

  if (!canto) {
    return (linha * 7 + coluna * 3 + linha * coluna) % 5 < 2
  }

  const borda = linha % 6 === 0 || coluna % 6 === 0 || coluna === 14 || coluna === 20 || linha === 14 || linha === 20
  const miolo = linha % 7 >= 2 && linha % 7 <= 4 && coluna % 7 >= 2 && coluna % 7 <= 4
  return borda || miolo
}

// Um "QR code" de enfeite, com o selo de teste por cima e uma linha que "lê" o código.
// Não recebe propriedades.
// Devolve o desenho.
function QrDeTeste() {
  const posicoes = Array.from({ length: 21 * 21 }, (_, indice) => [Math.floor(indice / 21), indice % 21])

  return (
    <div className="pix__qr">
      <svg viewBox="0 0 21 21" aria-hidden="true">
        {posicoes.filter(([linha, coluna]) => quadradoPintado(linha, coluna)).map(([linha, coluna]) => (
          <rect key={`${linha}-${coluna}`} x={coluna} y={linha} width="1" height="1" />
        ))}
      </svg>
      <span className="pix__leitor" aria-hidden="true" />
      <span className="pix__selo-teste">Ambiente de teste</span>
    </div>
  )
}

// O Pix SIMULADO: o desenho e o botão de copiar o código de teste.
// Recebe o plano escolhido.
// Devolve o conteúdo do passo do Pix.
export default function PixDeTeste({ plano }) {
  const [copiado, setCopiado] = useState('')

  // Copia o código Pix de TESTE.
  // Não recebe argumentos. Não devolve valor.
  async function copiarCodigo() {
    try {
      await navigator.clipboard.writeText(codigoPixDeTeste(plano))
      setCopiado('Código de teste copiado. Ele não paga nada.')
    } catch {
      setCopiado('Não foi possível copiar.')
    }
  }

  return (
    <div className="pix">
      <QrDeTeste />
      <Botao tipo="secundario" onClick={copiarCodigo}>Copiar código</Botao>
      {copiado ? <p role="status">{copiado}</p> : null}
    </div>
  )
}
