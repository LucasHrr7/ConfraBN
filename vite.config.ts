import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Nada embutido como data: — a Content-Security-Policy só aceita arquivo do próprio site.
  build: { assetsInlineLimit: 0 },
  // Em desenvolvimento a API roda à parte (npm run dev:api).
  server: { proxy: { '/api': 'http://127.0.0.1:3080' } },
});
