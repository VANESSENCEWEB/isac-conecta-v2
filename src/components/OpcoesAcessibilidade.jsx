// As três opções de acessibilidade e os ícones delas.
// Ficam num arquivo só porque aparecem em dois lugares:
//   • no menu lateral ☰ (celular);
//   • no botão de Acessibilidade do cabeçalho (computador).

// Letras "A" grande e pequena: Texto maior.
function IconeTextoMaior() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 18 7.5 6 12 18M4.6 14h5.8M14 18l3-8 3 8M15 15.5h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Círculo metade cheio: Alto contraste.
function IconeContraste() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </svg>
  )
}

// Linha de batimento: Menos animação.
function IconeOnda() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12h3l2-5 3 10 2-5h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Bonequinho de braços abertos: o símbolo universal de acessibilidade (botão do cabeçalho).
export function IconeAcessibilidade() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="7.3" r="1.5" fill="currentColor" />
      <path d="M7 10.2l5 1 5-1M12 11.2v3.3M12 14.5l-2.4 3.8M12 14.5l2.4 3.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// As três opções, na ordem do Figma. "id" é o nome guardado no aparelho (useAcessibilidade).
export const OPCOES_ACESSIBILIDADE = [
  { id: 'textoMaior', rotulo: 'Texto maior', Icone: IconeTextoMaior },
  { id: 'altoContraste', rotulo: 'Alto contraste', Icone: IconeContraste },
  { id: 'menosAnimacao', rotulo: 'Menos animação', Icone: IconeOnda },
]
