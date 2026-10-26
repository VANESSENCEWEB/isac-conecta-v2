# 06 · Telas e design

**Arquivo do Figma:** [ISAC CONECTA - MOBILE](https://www.figma.com/design/znliKOBTD6lG8lu9o9GTQq)
No Figma, a página **📖 Leia-me** tem o mapa completo das telas, com o link de cada uma. A página **🎨 Fundamentos** tem as cores, fontes e espaços, e a **Componentes** tem todas as peças.

> Para abrir uma tela direto: `https://www.figma.com/design/znliKOBTD6lG8lu9o9GTQq?node-id=` + o ID abaixo (troque `:` por `-`).

## Fundamentos (tokens)

Copie para `src/styles/tokens.css`:

```css
:root {
  /* Fundo e superfície */
  --cor-fundo-pagina: #FBF6EE;
  --cor-fundo-superficie: #FFFFFF;
  --cor-borda-padrao: #EDE5D8;

  /* Ações */
  --cor-acao-principal: #0F4D3A;       /* botões primários, cabeçalho da equipe */
  --cor-acao-publicar: #FF7A59;        /* botão Anunciar e o + */
  --cor-destaque-selo: #FFC845;        /* selo Destaque */

  /* Texto */
  --cor-texto-principal: #14231D;
  --cor-texto-secundario: #5B6B63;
  --cor-texto-inverso: #FFFFFF;
  --cor-texto-link: #C93F27;           /* links e o coração de favoritar */

  /* Status (fundo claro + texto escuro da mesma cor) */
  /* D18 (semáforo): ativo = azul | pendente = amarelo | ajuste = vermelho claro | recusado = vermelho | encerrado = cinza */
  /* Copie os valores exatos da coleção "ISAC · Tokens" no Figma (cor/status/...) */

  /* Fontes */
  --fonte-titulo: "Bricolage Grotesque", sans-serif;
  --fonte-texto: "DM Sans", sans-serif;

  /* Espaços (base 4) e cantos. raio/card é 24. O campo usa raio/medio, 18. */
  --espaco-1: 4px; --espaco-2: 8px; --espaco-3: 12px; --espaco-4: 16px; --espaco-5: 20px; --espaco-6: 24px; --espaco-8: 32px;
  --raio-pequeno: 12px; --raio-medio: 18px; --raio-card: 24px; --raio-pilula: 999px;

  /* Pino do mapa: #D23F2A. Imóveis (selo): #8A6200. O círculo claro continua #FFC845. */
}
```

**Estilos de texto:** Título/XL (Bricolage ExtraBold 30), Título/L, Título/M, Preço, Texto/Corpo, Texto/Corpo forte, Texto/Pequeno, Texto/Botão, Rótulo/Selo, Rótulo/Sobretítulo. Os tamanhos estão em 🎨 Fundamentos.

## Componentes (página Componentes)

| Componente no Figma | Arquivo React | Variações |
|---|---|---|
| Botão | `Botao.jsx` | tipo: primário, destaque, secundário, link, perigo, perigo-contorno · estado: padrão, pressionado, desabilitado · com/sem ícone |
| Selo de status | `SeloStatus.jsx` | pendente, ajuste, ativo, recusado, encerrado |
| Chip de ordenação | `ChipOrdenacao.jsx` | ativo sim/não |
| Chip de filtro ativo | `ChipFiltro.jsx` | com X para remover |
| Alerta | `Alerta.jsx` | informação, atenção (amarelo: pede ação), erro |
| Cabeçalho | `Cabecalho.jsx` | logo colorida, Anunciar, menu, busca |
| Cabeçalho · Equipe ISAC | `CabecalhoEquipe.jsx` | logo negativa, "Área da equipe" |
| Navegação inferior | `NavegacaoInferior.jsx` | perfil × item ativo |
| Categoria | `Categoria.jsx` | ativa sim/não (usa o ícone 3D) |
| Ícone 3D de categoria | `public/icones/*.png` | Todos, Produtos, Serviços, Imóveis, Vagas, Eventos, Comunitário (Microsoft Fluent Emoji, licença MIT) |
| Card de anúncio | `CardAnuncio.jsx` | verificado sim/não · agrupados sim/não |
| Logo / Horizontal colorida e negativa | `public/logo-*.png` | colorida em fundo claro, negativa em fundo escuro |

## Mapa das telas

### 👀 Visitante (13): página "PERFIL VISITANTE"
| # | Tela | ID no Figma | Rota | Responsável no grupo |
|---|---|---|---|---|
| 1 | Vitrine | 43:3 | `/` | Thawana |
| 2 | Folha de filtros | 37:893 | `/buscar` | Thawana |
| 3 | Folha de localização | 37:978 | (folha na Vitrine) | Thawana |
| 4 | Estado · Carregando | 36:496 | — | Thawana |
| 5 | Estado · Sem resultados | 36:620 | — | Thawana |
| 6 | Estado · Erro | 36:734 | — | Thawana |
| 7 | Detalhe · Importado do grupo | 31:299 | `/anuncio/:id` | Thawana |
| 8 | Detalhe · Comércio verificado | 31:441 | `/anuncio/:id` | Thawana |
| 9 | Modal de denúncia | 37:1065 | (modal no Detalhe) | Thawana |
| 10 | Anúncio indisponível | 36:849 | `/anuncio/:id` | Thawana |
| 11 | Entre para publicar | 36:927 | (aviso) | Luan |
| 12 | Termos de uso | 38:1018 | `/termos` | Luan |
| 13 | Política de privacidade | 38:1125 | `/privacidade` | Luan |

No desktop, a partir de 900 px, a mesma vitrine usa quase a largura da janela, com uma folga nas laterais. As categorias ficam em linha, os destaques passam sozinhos e a lista fica em duas colunas. A página "Desktop" do Figma ainda não tem um quadro separado.

### 🏠 Morador (14): página "Morador"
| # | Tela | ID | Rota | Responsável |
|---|---|---|---|---|
| 1 | Entrar | 39:151 | `/entrar` | Luan |
| 2 | Cadastro | 39:248 | `/cadastro` | Luan |
| 3 | Publicar · Entrada (importar) | 40:267 | `/publicar` | Suedson |
| 4 | Publicar · Entrada (texto livre) | 40:400 | `/publicar` | Suedson |
| 5 | Publicar · Processando | 40:504 | `/publicar` | Suedson |
| 6 | Publicar · Revisão | 33:2 | `/publicar` | Suedson |
| 7 | Confirmação de envio | 40:617 | `/publicar` | Suedson |
| 8 | Meus anúncios | 33:184 | `/meus-anuncios` | Suedson |
| 9 | Retorno · Ajuste solicitado | 41:537 | `/meus-anuncios/:id` | Suedson |
| 10 | Retorno · Recusado | 41:640 | `/meus-anuncios/:id` | Suedson |
| 11 | Editar anúncio | 41:743 | `/meus-anuncios/:id/editar` | Suedson |
| 12 | Encerrar ou excluir | 41:863 | (folha) | Suedson |
| 13 | Detalhe do próprio anúncio | 41:920 | `/meus-anuncios/:id` | Suedson |
| 14 | Perfil | 41:1027 | `/perfil` | Suedson |

### 🛡️ Moderador (9): página "Moderador"
| # | Tela | ID | Rota | Responsável |
|---|---|---|---|---|
| 1 | Entrar | 59:15 | `/equipe/entrar` | Luan |
| 2 | Fila de moderação | 59:58 | `/equipe/fila` | Luan |
| 3 | Análise do anúncio | 59:179 | `/equipe/anuncio/:id` | Luan |
| 4 | Motivo da decisão (recusar / pedir ajuste) | 60:110 | (folha) | Luan |
| 5 | Denúncias | 60:167 | `/equipe/denuncias` | Luan |
| 6 | Pedidos de selo | 60:294 | `/equipe/selos` | Luan |
| 7 | Painel de impacto | 62:231 | `/equipe/painel` | Luan |
| 8 | Usuários | 62:351 | `/equipe/usuarios` | Luan |
| 9 | Categorias | 62:479 | `/equipe/categorias` | Luan |

### 🏪 Comércio (6): em desenho (Matheus), código: Suedson
Os requisitos estão na página Comércio do Figma ("Requisitos · Fluxo de destaque") e o rascunho do Termo de Destaque também.
1. Área do comércio: plano Grátis × Destaque · `/negocio`
2. Contratar destaque: resumo, Pix simulado, aceite · `/negocio/destaque`
3. Destaque em análise / ativado, com comprovante
4. Status do destaque no perfil: Renovar e histórico
5. Pedir selo de verificado · `/negocio/selo`
6. Acompanhar o pedido do selo

## Regras visuais
- Pinos de mapa e localização: **vermelhos**.
- Alertas que pedem ação: **amarelos**.
- Botões:
  - desabilitado: **cinza com contorno**;
  - Cancelar e secundários: **sempre com contorno**;
  - ações destrutivas: **vermelho** (cheio ou contorno).
- Coração de favoritar: **círculo branco com coração em contorno vermelho**, igual em todos os lugares.
- Seguir as **heurísticas de Nielsen**: status visível, confirmação antes de apagar, mensagens de erro que dizem como resolver.
