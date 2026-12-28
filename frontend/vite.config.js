import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const backendTarget = process.env.VITE_API_URL || 'http://localhost:3005'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
  },
  server: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 5173,
    allowedHosts: 'all',
    hmr: false,
    ws: false,
    proxy: {
      '/admin': backendTarget,
      '/api': backendTarget,
      '/uploads': backendTarget,
      '/downloads': backendTarget,
    },
  },
})
