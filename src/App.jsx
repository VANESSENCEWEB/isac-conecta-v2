import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProvedorFavoritos } from './contexto/Favoritos.jsx'
import { ProvedorSessao } from './contexto/Sessao.jsx'
import RotaProtegida, { RotaSoVisitante } from './components/RotaProtegida.jsx'
import SeletorPerfil from './components/SeletorPerfil.jsx'
import Componentes from './pages/Componentes.jsx'
import Cadastro from './pages/Cadastro.jsx'
import Detalhe from './pages/Detalhe.jsx'
import Entrar from './pages/Entrar.jsx'
import Perfil from './pages/Perfil.jsx'
import Regras from './pages/Regras.jsx'
import Publicar from './pages/Publicar.jsx'
import ConviteAberto from './pages/visitante/ConviteAberto.jsx'
import TelaEtapa from './pages/TelaEtapa.jsx'
import Vitrine from './pages/Vitrine.jsx'
import AnaliseAnuncio from './pages/equipe/AnaliseAnuncio.jsx'
import EntrarEquipe from './pages/equipe/EntrarEquipe.jsx'
import FilaConvites from './pages/equipe/FilaConvites.jsx'
import FilaModeracao from './pages/equipe/FilaModeracao.jsx'
import ImportarConvites from './pages/equipe/ImportarConvites.jsx'
import ListaCategorias from './pages/equipe/ListaCategorias.jsx'
import ListaDenuncias from './pages/equipe/ListaDenuncias.jsx'
import ListaUsuarios from './pages/equipe/ListaUsuarios.jsx'
import EditarAnuncio from './pages/morador/EditarAnuncio.jsx'
import MeuAnuncio from './pages/morador/MeuAnuncio.jsx'
import MeusAnuncios from './pages/morador/MeusAnuncios.jsx'

const QUEM_ANUNCIA = ['morador', 'comercio']

// Liga as rotas do documento de arquitetura.
// Não recebe propriedades.
// Devolve o roteador e, no desenvolvimento, a faixa para simular o perfil.
export default function App() {
  return (
    <BrowserRouter>
      <ProvedorSessao>
        <ProvedorFavoritos>
          {import.meta.env.DEV ? <SeletorPerfil /> : null}
          <Routes>
            <Route path="/" element={<Vitrine />} />
            <Route path="/buscar" element={<Vitrine />} />
            <Route path="/anuncio/:id" element={<Detalhe />} />
            <Route path="/termos" element={<Regras aba="termos" />} />
            <Route path="/privacidade" element={<Regras aba="privacidade" />} />
            <Route
              path="/entrar"
              element={
                <RotaSoVisitante>
                  <Entrar />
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
                  <TelaEtapa
                    titulo="Negócio"
                    etapa="10"
                    texto="A área do comércio entra na etapa 10."
                    links={[
                      { rotulo: 'Destaque', para: '/negocio/destaque' },
                      { rotulo: 'Selo', para: '/negocio/selo' },
                    ]}
                  />
                </RotaProtegida>
              }
            />
            <Route
              path="/negocio/destaque"
              element={
                <RotaProtegida papeis={['comercio']}>
                  <TelaEtapa
                    titulo="Destaque"
                    etapa="10"
                    texto="O pagamento do destaque é simulado e entra na etapa 10, com o selo Ambiente de teste."
                    links={[{ rotulo: 'Voltar para Negócio', para: '/negocio' }]}
                  />
                </RotaProtegida>
              }
            />
            <Route
              path="/negocio/selo"
              element={
                <RotaProtegida papeis={['comercio']}>
                  <TelaEtapa
                    titulo="Selo"
                    etapa="10"
                    texto="Pedir e acompanhar o selo entra na etapa 10."
                    links={[{ rotulo: 'Voltar para Negócio', para: '/negocio' }]}
                  />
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
              path="/equipe/selos"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <TelaEtapa titulo="Selos" etapa="10" texto="Os pedidos de selo entram na etapa 10." />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/painel"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <TelaEtapa titulo="Painel" etapa="11" texto="O painel de impacto entra na etapa 11." />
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
