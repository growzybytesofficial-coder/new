import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const backendTarget = process.env.VITE_API_URL || 'http://localhost:3005';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/admin/',
  server: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    hmr: false,
    ws: false,
    proxy: {
      '/api': backendTarget,
      '/uploads': backendTarget,
      '/cart-photos': backendTarget,
    },
  },
  build: {
    outDir: 'dist',
  },
});
