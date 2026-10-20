// Escolhe a saudação conforme o horário do computador.
// Recebe uma data. Sem argumento, usa agora.
// Devolve o texto em maiúsculas, como no Figma.
export function montarSaudacao(data = new Date()) {
  const hora = data.getHours()

  if (hora < 12) {
    return 'BOM DIA, VIZINHANÇA'
  }

  if (hora < 18) {
    return 'BOA TARDE, VIZINHANÇA'
  }

  return 'BOA NOITE, VIZINHANÇA'
}
