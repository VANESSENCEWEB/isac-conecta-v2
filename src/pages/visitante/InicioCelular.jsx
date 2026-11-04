import { Link } from 'react-router-dom'
import BuscaAnimada from './BuscaAnimada.jsx'
import CarrosselCategorias from './CarrosselCategorias.jsx'
import './InicioCelular.css'

// A primeira tela da página inicial no CELULAR, como no Figma "▶ Início · Home completa".
// Tudo cabe numa tela só, sem rolar: busca animada, foto, título, categorias passando
// sozinhas e os dois botões. Embaixo, "Como funciona ↓" leva para o resto da página.
// No computador ela some (o topo do computador continua o mesmo de antes, em Inicio.jsx).
// Não recebe propriedades.
// Devolve a seção.
export default function InicioCelular() {
  return (
    <section className="inicio-cel" aria-labelledby="titulo-inicio-celular">
      <BuscaAnimada />

      <div className="inicio-cel__capa">
        <img
          src="/video/capa.jpg"
          alt="Mão segurando um celular com a mensagem “vendo fogão 4 bocas 250”, como as que chegam no grupo do bairro"
          width="308"
          height="448"
          fetchPriority="high"
          decoding="async"
        />
      </div>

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
