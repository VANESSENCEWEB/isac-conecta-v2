import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProvedorFavoritos } from './contexto/Favoritos.jsx'
import { ProvedorSessao } from './contexto/Sessao.jsx'
import RolarParaOTopo from './components/RolarParaOTopo.jsx'
import RotaProtegida, { RotaSoVisitante } from './components/RotaProtegida.jsx'
import Componentes from './pages/Componentes.jsx'
import Cadastro from './pages/Cadastro.jsx'
import ConfirmarTelefone from './pages/ConfirmarTelefone.jsx'
import Detalhe from './pages/Detalhe.jsx'
import Entrar from './pages/Entrar.jsx'
import RecuperarSenha from './pages/RecuperarSenha.jsx'
import Perfil from './pages/Perfil.jsx'
import Regras from './pages/Regras.jsx'
import Publicar from './pages/Publicar.jsx'
import ContratarDestaque from './pages/comercio/ContratarDestaque.jsx'
import Negocio from './pages/comercio/Negocio.jsx'
import PedirSelo from './pages/comercio/PedirSelo.jsx'
import ConviteAberto from './pages/visitante/ConviteAberto.jsx'
import PaginaRaiz from './pages/PaginaRaiz.jsx'
import Vitrine from './pages/Vitrine.jsx'
import AnaliseAnuncio from './pages/equipe/AnaliseAnuncio.jsx'
import EntrarEquipe from './pages/equipe/EntrarEquipe.jsx'
import FilaConvites from './pages/equipe/FilaConvites.jsx'
import ConfirmarWhatsapp from './pages/equipe/ConfirmarWhatsapp.jsx'
import SelosEDestaques from './pages/equipe/SelosEDestaques.jsx'
import FilaModeracao from './pages/equipe/FilaModeracao.jsx'
import ImportarConvites from './pages/equipe/ImportarConvites.jsx'
import ListaCategorias from './pages/equipe/ListaCategorias.jsx'
import ListaDenuncias from './pages/equipe/ListaDenuncias.jsx'
import ListaUsuarios from './pages/equipe/ListaUsuarios.jsx'
// O painel de gestão usa a biblioteca de gráficos (pesada): só baixa quando a equipe abre a página.
const PainelImpacto = lazy(() => import('./pages/equipe/PainelImpacto.jsx'))
import ContaDaEquipe from './pages/equipe/ContaDaEquipe.jsx'
import EditarAnuncio from './pages/morador/EditarAnuncio.jsx'
import MeuAnuncio from './pages/morador/MeuAnuncio.jsx'
import MeusAnuncios from './pages/morador/MeusAnuncios.jsx'

const QUEM_ANUNCIA = ['morador', 'comercio']

// Liga as rotas do documento de arquitetura.
// Não recebe propriedades.
// Devolve o roteador com todas as telas.
export default function App() {
  return (
    <BrowserRouter>
      {/* Toda página nova abre no topo (menos âncoras e o botão Voltar). */}
      <RolarParaOTopo />
      <ProvedorSessao>
        <ProvedorFavoritos>
          <Routes>
            {/* "/" = página inicial para quem chega sem conta; vitrine para quem entrou. */}
            <Route path="/" element={<PaginaRaiz />} />
            <Route path="/vitrine" element={<Vitrine />} />
            <Route path="/buscar" element={<Vitrine />} />
            <Route path="/anuncio/:id" element={<Detalhe />} />
            <Route path="/termos" element={<Regras aba="termos" />} />
            <Route path="/privacidade" element={<Regras aba="privacidade" />} />
            <Route path="/termo-destaque" element={<Regras aba="destaque" />} />
            <Route
              path="/entrar"
              element={
                <RotaSoVisitante>
                  <Entrar />
                </RotaSoVisitante>
              }
            />
            <Route
              path="/recuperar-senha"
              element={
                <RotaSoVisitante>
                  <RecuperarSenha />
                </RotaSoVisitante>
              }
            />
            <Route
              path="/cadastro"
              element={
                <RotaSoVisitante>
                  <Cadastro />
                </RotaSoVisitante>
              }
            />
            <Route
              path="/equipe/entrar"
              element={<EntrarEquipe />}
            />
            {/* Confirmar o WhatsApp (D24): qualquer pessoa logada. */}
            <Route
              path="/confirmar-telefone"
              element={
                <RotaProtegida>
                  <ConfirmarTelefone />
                </RotaProtegida>
              }
            />
            <Route
              path="/publicar"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <Publicar />
                </RotaProtegida>
              }
            />
            <Route
              path="/meus-anuncios"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <MeusAnuncios />
                </RotaProtegida>
              }
            />
            <Route
              path="/meus-anuncios/:id"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <MeuAnuncio />
                </RotaProtegida>
              }
            />
            <Route
              path="/meus-anuncios/:id/editar"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <EditarAnuncio />
                </RotaProtegida>
              }
            />
            <Route
              path="/perfil"
              element={
                <RotaProtegida>
                  <Perfil />
                </RotaProtegida>
              }
            />
            <Route
              path="/negocio"
              element={
                <RotaProtegida papeis={['comercio']}>
                  <Negocio />
                </RotaProtegida>
              }
            />
            <Route
              path="/negocio/destaque"
              element={
                <RotaProtegida papeis={['comercio']}>
                  <ContratarDestaque />
                </RotaProtegida>
              }
            />
            <Route
              path="/negocio/selo"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <PedirSelo />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/fila"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <FilaModeracao />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/anuncio/:id"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <AnaliseAnuncio />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/convites"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <FilaConvites />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/convites/importar"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <ImportarConvites />
                </RotaProtegida>
              }
            />
            {/* Aberta para todos: o dono do anúncio abre pelo link do WhatsApp, com ou sem conta. */}
            <Route path="/convite/:codigo" element={<ConviteAberto />} />
            <Route
              path="/equipe/denuncias"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <ListaDenuncias />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/telefones"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <ConfirmarWhatsapp />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/selos"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <SelosEDestaques />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/painel"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <Suspense fallback={<p style={{ padding: 32, textAlign: 'center' }}>Carregando o painel…</p>}>
                    <PainelImpacto />
                  </Suspense>
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/usuarios"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <ListaUsuarios />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/usuarios/:id"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <ContaDaEquipe />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/categorias"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <ListaCategorias />
                </RotaProtegida>
              }
            />
            <Route path="/componentes" element={<Componentes />} />
          </Routes>
        </ProvedorFavoritos>
      </ProvedorSessao>
    </BrowserRouter>
  )
}
