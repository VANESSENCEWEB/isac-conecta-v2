import { Link } from 'react-router-dom'
import VitrineEmAcao from '../../components/motion/VitrineEmAcao.jsx'
import CarrosselCategorias from './CarrosselCategorias.jsx'
import './InicioCelular.css'

// A primeira tela da página inicial no CELULAR, como no Figma "▶ Início · Home completa".
// A busca animada fica no cabeçalho fixo (Cabecalho). Aqui embaixo, sem precisar rolar:
//   • o card verde em movimento (VitrineEmAcao): mensagem do grupo → IA lê → anúncio na vitrine;
//   • título e subtítulo;
//   • categorias passando sozinhas;
//   • os botões Explorar meu bairro e Já tenho conta.
// No computador ela some (o topo do computador continua o mesmo de antes, em Inicio.jsx).
// Não recebe propriedades.
// Devolve a seção.
export default function InicioCelular() {
  return (
    <section className="inicio-cel" aria-labelledby="titulo-inicio-celular">
      <VitrineEmAcao />

      <div className="inicio-cel__texto">
        <h1 id="titulo-inicio-celular">
          No grupo, seu anúncio some. <span>Aqui, ele fica.</span>
        </h1>
        <p>Descubra produtos, serviços, imóveis e vagas. Tudo pertinho de você.</p>
      </div>

      <CarrosselCategorias />

      <div className="inicio-cel__acoes">
        <Link className="botao botao--destaque" to="/vitrine">
          Explorar meu bairro <span aria-hidden="true">→</span>
        </Link>
        <Link className="botao botao--secundario" to="/entrar">Já tenho conta · Entrar</Link>
      </div>

      <Link className="inicio__descer inicio-cel__descer" to="/#como-funciona">
        Como funciona <span aria-hidden="true">↓</span>
      </Link>
    </section>
  )
}
