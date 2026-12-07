import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    // During development the browser only talks to Vite (localhost:5173).
    // Any request starting with /api is forwarded to FastAPI, minus the /api prefix:
    //   browser -> GET /api/applications -> Vite -> GET http://localhost:8000/applications
    // The browser only ever sees one origin, so no CORS setup is needed yet.
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
