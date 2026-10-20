// Formata a distância com vírgula, no padrão do Brasil.
// Recebe os quilômetros (número).
// Devolve um texto, por exemplo "2,1 km" ou "6 km".
export function formatarDistancia(km) {
  const texto = Number.isInteger(km) ? String(km) : km.toFixed(1).replace('.', ',')
  return `${texto} km`
}
