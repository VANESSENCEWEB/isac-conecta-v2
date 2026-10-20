import './SeloStatus.css'

const TEXTOS = {
  pendente: 'Pendente',
  ajuste: 'Ajuste solicitado',
  ativo: 'Ativo',
  recusado: 'Recusado',
  encerrado: 'Encerrado',
}

// Traduz o status guardado no banco para o texto do selo.
// Recebe pendente, ajuste, ativo, recusado ou encerrado.
// Devolve o rótulo em português. Se o status for desconhecido, devolve ele mesmo.
function textoDoStatus(status) {
  return TEXTOS[status] || status
}

// Mostra o selo colorido do anúncio.
// Recebe o status.
// Devolve a etiqueta com a bolinha e o nome do status.
export default function SeloStatus({ status = 'pendente' }) {
  return (
    <span className={`selo-status selo-status--${status}`}>
      <span className="selo-status__bolinha" aria-hidden="true" />
      {textoDoStatus(status)}
    </span>
  )
}
