import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProvedorFavoritos } from './contexto/Favoritos.jsx'
import { ProvedorSessao } from './contexto/Sessao.jsx'
import RotaProtegida, { RotaSoVisitante } from './components/RotaProtegida.jsx'
import SeletorPerfil from './components/SeletorPerfil.jsx'
import Componentes from './pages/Componentes.jsx'
import Detalhe from './pages/Detalhe.jsx'
import Regras from './pages/Regras.jsx'
import TelaEtapa from './pages/TelaEtapa.jsx'
import Vitrine from './pages/Vitrine.jsx'

const AVISO_RESPONSABILIDADE =
  'O ISAC só disponibiliza o espaço. A responsabilidade pelo anúncio é de quem publica, não do ISAC.'

const QUEM_ANUNCIA = ['morador', 'comercio']

// Liga as rotas do documento de arquitetura.
// Não recebe propriedades.
// Devolve o roteador, a sessão de teste e a faixa para trocar o perfil.
export default function App() {
  return (
    <BrowserRouter>
      <ProvedorSessao>
        <ProvedorFavoritos>
          <SeletorPerfil />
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
                  <TelaEtapa
                    titulo="Entrar"
                    etapa="5"
                    texto="O formulário de telefone e senha entra na etapa 5. Por enquanto, use a faixa Perfil de teste."
                  />
                </RotaSoVisitante>
              }
            />
            <Route
              path="/cadastro"
              element={
                <RotaSoVisitante>
                  <TelaEtapa
                    titulo="Criar conta"
                    etapa="5"
                    texto="O cadastro com nome, telefone, bairro e senha entra na etapa 5."
                    aviso={AVISO_RESPONSABILIDADE}
                  />
                </RotaSoVisitante>
              }
            />
            <Route
              path="/equipe/entrar"
              element={
                <TelaEtapa
                  titulo="Entrar da equipe"
                  etapa="9"
                  texto="O login da equipe do ISAC entra na etapa 9. Qualquer pessoa pode abrir esta página."
                />
              }
            />
            <Route
              path="/publicar"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <TelaEtapa
                    titulo="Publicar"
                    etapa="7"
                    texto="Colar o texto, a revisão com a IA e o envio para a moderação entram na etapa 7."
                    aviso={AVISO_RESPONSABILIDADE}
                  />
                </RotaProtegida>
              }
            />
            <Route
              path="/meus-anuncios"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <TelaEtapa
                    titulo="Meus anúncios"
                    etapa="8"
                    texto="A lista dos seus anúncios, com os status, entra na etapa 8."
                    links={[
                      { rotulo: 'Abrir um anúncio de exemplo', para: '/meus-anuncios/1' },
                      { rotulo: 'Editar um anúncio de exemplo', para: '/meus-anuncios/1/editar' },
                    ]}
                  />
                </RotaProtegida>
              }
            />
            <Route
              path="/meus-anuncios/:id"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <TelaEtapa
                    titulo="Seu anúncio"
                    etapa="8"
                    texto="O detalhe de um anúncio seu entra na etapa 8."
                    links={[{ rotulo: 'Voltar para Meus anúncios', para: '/meus-anuncios' }]}
                  />
                </RotaProtegida>
              }
            />
            <Route
              path="/meus-anuncios/:id/editar"
              element={
                <RotaProtegida papeis={QUEM_ANUNCIA}>
                  <TelaEtapa
                    titulo="Editar anúncio"
                    etapa="8"
                    texto="A edição, que volta o anúncio para pendente, entra na etapa 8."
                    links={[{ rotulo: 'Voltar para Meus anúncios', para: '/meus-anuncios' }]}
                  />
                </RotaProtegida>
              }
            />
            <Route
              path="/perfil"
              element={
                <RotaProtegida>
                  <TelaEtapa
                    titulo="Perfil"
                    etapa="8"
                    texto="Sair e excluir a conta entram na etapa 8. O papel de verdade virá de perfis_privados.papel."
                  />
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
                  <TelaEtapa
                    titulo="Fila"
                    etapa="9"
                    texto="A fila de moderação entra na etapa 9."
                    links={[{ rotulo: 'Abrir um anúncio da fila', para: '/equipe/anuncio/1' }]}
                  />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/anuncio/:id"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <TelaEtapa
                    titulo="Análise"
                    etapa="9"
                    texto="A análise de um anúncio entra na etapa 9."
                    links={[{ rotulo: 'Voltar para a Fila', para: '/equipe/fila' }]}
                  />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/denuncias"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <TelaEtapa titulo="Denúncias" etapa="9" texto="A lista de denúncias entra na etapa 9." />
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
                  <TelaEtapa titulo="Usuários" etapa="9" texto="Suspender uma conta entra na etapa 9." />
                </RotaProtegida>
              }
            />
            <Route
              path="/equipe/categorias"
              element={
                <RotaProtegida papeis={['moderador']}>
                  <TelaEtapa titulo="Categorias" etapa="9" texto="Ligar e desligar categorias entra na etapa 9." />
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
