import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// O Spring Boot precisa estar rodando (na 8080, ou na porta de BACKEND_PORT); o Vite repassa a API e as fotos
// para ele, então o navegador enxerga tudo na mesma origem e o cookie de sessão funciona sem CORS.
const backend = `http://127.0.0.1:${process.env.BACKEND_PORT || 8080}`

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.PORT) || 5173,
    strictPort: true,
    proxy: {
      '/api': backend,
      '/uploads': backend,
      // Entrar com o Google: a ida (/oauth2/authorization/google) e a volta (/login/oauth2/code/google).
      '/oauth2': backend,
      '/login/oauth2': backend,
    },
  },
})
