import { PAPEIS, useSessao } from '../hooks/useSessao.js'
import './SeletorPerfil.css'

const NOMES = {
  visitante: 'Visitante',
  morador: 'Morador',
  comercio: 'Comércio',
  moderador: 'Moderador',
}

// Faixa só do modo de desenvolvimento. Troca a navegação desta aba.
// Não recebe propriedades: o papel vem da sessão.
// Devolve os quatro botões. Não muda o papel gravado no banco.
export default function SeletorPerfil() {
  const { papel, trocarPapel } = useSessao()

  return (
    <div className="seletor-perfil">
      <p>Perfil de teste</p>
      <p className="seletor-perfil__nota">Não muda a conta de verdade</p>
      <div role="group" aria-label="Escolher perfil de teste">
        {PAPEIS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={papel === item}
            className={papel === item ? 'seletor-perfil__opcao seletor-perfil__opcao--ativa' : 'seletor-perfil__opcao'}
            onClick={() => trocarPapel(item)}
          >
            {NOMES[item]}
          </button>
        ))}
      </div>
    </div>
  )
}
