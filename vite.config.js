import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Configura o Vite para entender arquivos do React (.jsx).
// Não recebe argumentos.
// Devolve o objeto de configuração que o Vite lê ao rodar `npm run dev`.
export default defineConfig({
  plugins: [react()],
})
