// Monta a demonstração num HTML só: node demo/montar.mjs [pasta de saída]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { build } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = path.resolve(process.argv[2] ?? path.join(raiz, 'demo', 'saida'));

const semPainel = {
  name: 'sem-painel',
  enforce: 'pre',
  // Fora do Painel Benenutri: não manda mensagem à página que hospeda a demonstração.
  transform: (codigo, id) =>
    /src[\\/]lib[\\/]theme\.ts$/.test(id) ? codigo.replace('window.parent !== window', 'false') : undefined,
};

const r = await build({
  root: raiz,
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  plugins: [semPainel, react(), tailwindcss()],
  resolve: {
    alias: [
      { find: '@/lib/api', replacement: path.join(raiz, 'demo/api.ts') },
      { find: '@', replacement: path.join(raiz, 'src') },
    ],
  },
  build: {
    write: false,
    assetsInlineLimit: 1e8,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { input: path.join(raiz, 'demo/main.tsx'), output: { format: 'iife' } },
  },
});
const arquivos = [r].flat().flatMap((b) => b.output);
const js = arquivos.filter((a) => a.type === 'chunk').map((a) => a.code).join('\n').replaceAll('</script', '<\\/script');
const css = arquivos.filter((a) => a.fileName.endsWith('.css')).map((a) => a.source).join('\n');
console.log(arquivos.map((a) => a.fileName).join(', '));

fs.mkdirSync(saida, { recursive: true });
fs.writeFileSync(
  path.join(saida, 'index.html'),
  `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sorteio de mesas da confra</title>
<meta name="claude:search" content="Demonstração para celular do sorteio de mesas da confraternização da Benenutri. A pessoa informa nome e CPF, vê uma ficha girar e descobre a sua mesa numa tela verde com confete. O sorteio é simulado e nada é enviado.">
<meta name="theme-color" content="#f4f5f3">
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`
);
console.log(path.join(saida, 'index.html'), Math.round(fs.statSync(path.join(saida, 'index.html')).size / 1024) + ' KB', (css.match(/data:/g) ?? []).length + ' data URIs no CSS');
