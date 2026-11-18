import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { categorias } from '../dados/categorias.js'
import useGavetaAberta from '../hooks/useGavetaAberta.js'
import './FolhaFiltros.css'

// As duas ordens da vitrine.
const ORDENS = [
  { id: 'recentes', rotulo: 'Mais recentes' },
  { id: 'preco', rotulo: 'Menor preço' },
]

// O que a folha guarda quando a pessoa ainda não escolheu nada.
const PADRAO = { busca: '', categoria: 'todos', bairro: '', ordem: 'recentes' }

// Ícone de lupa do campo Palavra-chave.
function IconeLupa() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="m20 20-3.5-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

// Ícone de fechar (X). Escondido do leitor de tela: o botão tem aria-label.
function IconeFechar() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

// Uma pílula que liga e desliga (aria-pressed), usada em Categoria, Bairro e Ordem.
// Recebe: ligada (true/false), o que fazer ao tocar, o ícone (opcional) e o texto.
// Devolve o botão.
function Pilula({ ligada, onEscolher, icone, children }) {
  return (
    <button type="button" className="folha-filtros__pilula" aria-pressed={ligada} onClick={onEscolher}>
      {icone ? <img src={icone} alt="" width="20" height="20" /> : null}
      {children}
    </button>
  )
}

// O miolo da folha. Só existe enquanto ela está aberta: assim o rascunho
// sempre começa igual aos filtros de agora, toda vez que a folha abre.
// Recebe as mesmas propriedades da FolhaFiltros (menos "aberto").
// Devolve a folha.
function PainelDaFolha({ valores, bairros, onAplicar, onFechar }) {
  const painelRef = useRef(null)
  const [rascunho, setRascunho] = useState({ ...PADRAO, ...valores })

  useGavetaAberta(true, onFechar, painelRef)

  // Troca um dos filtros do rascunho.
  // Recebe o nome do filtro e o valor novo.
  // Não devolve valor.
  function escolher(campo, valor) {
    setRascunho((atual) => ({ ...atual, [campo]: valor }))
  }

  return createPortal(
    <div className="folha-filtros">
      <div className="folha-filtros__fundo" onClick={onFechar} aria-hidden="true" />

      <div ref={painelRef} className="folha-filtros__painel" role="dialog" aria-modal="true" aria-labelledby="folha-filtros-titulo">
        <span className="folha-filtros__alca" aria-hidden="true" />

        <header className="folha-filtros__topo">
          <h2 id="folha-filtros-titulo">Filtros</h2>
          <button type="button" className="folha-filtros__fechar" onClick={onFechar} aria-label="Fechar filtros">
            <IconeFechar />
          </button>
        </header>

        <div className="folha-filtros__corpo">
          {/* Palavra-chave: a mesma busca do topo (procura no título e na descrição do anúncio). */}
          <section className="folha-filtros__grupo">
            <label className="folha-filtros__rotulo" htmlFor="filtro-palavra">Palavra-chave</label>
            <div className="folha-filtros__campo">
              <IconeLupa />
              <input
                id="filtro-palavra"
                type="search"
                value={rascunho.busca}
                maxLength={80}
                placeholder="Ex.: fogão, diarista, casa em Gaibu"
                autoComplete="off"
                enterKeyHint="search"
                onChange={(evento) => escolher('busca', evento.target.value)}
                onKeyDown={(evento) => {
                  if (evento.key === 'Enter') onAplicar(rascunho)
                }}
              />
            </div>
          </section>

          <section className="folha-filtros__grupo" aria-labelledby="filtro-categoria">
            <h3 id="filtro-categoria">Categoria</h3>
            <div className="folha-filtros__pilulas">
              {categorias.map((item) => (
                <Pilula
                  key={item.id}
                  ligada={rascunho.categoria === item.id}
                  onEscolher={() => escolher('categoria', item.id)}
                  icone={item.icone}
                >
                  {item.nome}
                </Pilula>
              ))}
            </div>
          </section>

          <section className="folha-filtros__grupo" aria-labelledby="filtro-bairro">
            <h3 id="filtro-bairro">Bairro</h3>
            <div className="folha-filtros__pilulas">
              <Pilula ligada={rascunho.bairro === ''} onEscolher={() => escolher('bairro', '')}>
                Todos os bairros
              </Pilula>
              {bairros.map((nome) => (
                <Pilula key={nome} ligada={rascunho.bairro === nome} onEscolher={() => escolher('bairro', nome)}>
                  {nome}
                </Pilula>
              ))}
            </div>
          </section>

          <section className="folha-filtros__grupo" aria-labelledby="filtro-ordem">
            <h3 id="filtro-ordem">Ordenar por</h3>
            <div className="folha-filtros__segmento">
              {ORDENS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={rascunho.ordem === item.id}
                  onClick={() => escolher('ordem', item.id)}
                >
                  {item.rotulo}
                </button>
              ))}
            </div>
          </section>
        </div>

        <footer className="folha-filtros__rodape">
          <button type="button" className="botao botao--secundario folha-filtros__limpar" onClick={() => setRascunho(PADRAO)}>
            Limpar
          </button>
          <button type="button" className="botao botao--destaque folha-filtros__aplicar" onClick={() => onAplicar(rascunho)}>
            Ver anúncios
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}

// Folha de Filtros que sobe de baixo (padrão de filtro no celular).
// Mostra Palavra-chave, Categoria, Bairro (localização) e Ordenar por; embaixo, "Limpar" e "Ver anúncios".
// A escolha só vale ao tocar em "Ver anúncios" (até lá é um rascunho, dá para desistir).
// Fecha com X, Esc ou tocando fora. No computador vira uma caixa no meio da tela.
// Recebe:
//   aberto     → true mostra a folha
//   valores    → { busca, categoria, bairro, ordem } de agora
//   bairros    → lista de nomes de bairro com anúncio
//   onAplicar  → função que recebe { busca, categoria, bairro, ordem } escolhidos
//   onFechar   → função que fecha sem mudar nada
// Devolve a folha, ou nada quando está fechada.
export default function FolhaFiltros({ aberto, valores = PADRAO, bairros = [], onAplicar, onFechar }) {
  if (!aberto) {
    return null
  }

  return <PainelDaFolha valores={valores} bairros={bairros} onAplicar={onAplicar} onFechar={onFechar} />
}
