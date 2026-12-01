/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    // In development the browser only talks to Vite (localhost:5173).
    // Any request that starts with /api is forwarded by Vite to FastAPI,
    // with the /api prefix removed:
    //   browser -> GET /api/applications -> Vite -> GET http://localhost:8000/applications
    // Because the browser sees a single origin, no CORS setup is needed in dev.
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET ?? 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },

  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Make tests independent of whatever is in a local .env file.
    env: { VITE_API_URL: '/api' },
  },
})
