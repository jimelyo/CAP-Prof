import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite abrir la app desde electron (file://) y desde Capacitor (WebView local)
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  build: { outDir: 'dist', target: 'es2020', chunkSizeWarningLimit: 6000 },
});
