// =============================================================================
// MOLDURA "COMPUTADOR + CELULAR" (o mockup da galeria)
// Mesma ideia da ferramenta mockup.mjs da Vanessa (pasta ferramentas/mockup):
// uma janela de navegador com as 3 bolinhas e, por cima, no canto direito, um celular.
// Aqui ela recebe as duas fotos já tiradas e devolve o HTML da cena;
// quem fotografa a cena é o capturar.js.
// =============================================================================

// Tamanho da cena (a imagem final). 1600 × 1000, igual à ferramenta mockup.
export const CENA = { width: 1600, height: 1000 }

// Transforma a foto (Buffer do Playwright) em texto, para usar direto no <img src="...">.
// Recebe o Buffer da imagem e o tipo ("jpeg" ou "png").
// Devolve o endereço "data:image/...;base64,...".
export function emTexto(buffer, tipo = 'jpeg') {
  return `data:image/${tipo};base64,${buffer.toString('base64')}`
}

// Monta o HTML da cena.
// Recebe as fotos já em texto (emTexto): a do computador (pode ser null,
// quando a tela só existe no celular, como o menu ☰) e a do celular.
// Devolve o HTML completo da página da moldura.
// Para mudar cores, tamanhos ou arredondamento, é só mexer no CSS abaixo.
export function montarMoldura(fotoComputador, fotoCelular) {
  const janela = fotoComputador
    ? `<div class="janela"><div class="barra"><span></span><span></span><span></span></div>
         <img src="${fotoComputador}" alt="" /></div>`
    : `<div class="janela janela--vazia"><div class="barra"><span></span><span></span><span></span></div>
         <p>Esta tela só existe no celular</p></div>`

  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; background: #1f1e1b; }
  .cena { position: relative; width: ${CENA.width}px; height: ${CENA.height}px; overflow: hidden; }
  .janela {
    position: absolute; left: 60px; top: 60px; width: 1300px;
    border-radius: 14px; overflow: hidden; background: #2b2a26;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.5);
  }
  .barra { height: 44px; display: flex; align-items: center; gap: 9px; padding: 0 18px; }
  .barra span { width: 13px; height: 13px; border-radius: 50%; background: #45433d; }
  .janela img { display: block; width: 100%; }
  .janela--vazia p {
    display: grid; place-items: center; height: 760px; margin: 0;
    color: #8a877e; font: 600 28px/1.4 system-ui, sans-serif;
  }
  .celular {
    position: absolute; right: 60px; top: 230px; width: 340px;
    padding: 12px; border-radius: 52px; background: #111;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6), inset 0 0 0 2px #3a3833;
  }
  .celular img { display: block; width: 100%; border-radius: 40px; }
</style></head>
<body><div class="cena">
  ${janela}
  <div class="celular"><img src="${fotoCelular}" alt="" /></div>
</div></body></html>`
}
