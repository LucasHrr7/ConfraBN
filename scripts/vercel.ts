// Monta o que a Vercel publica, em .vercel/output (Build Output API): o site
// como arquivo parado e a API como uma função só, já num arquivo único.
import { rmSync, writeFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { build } from 'vite';
import { cabecalhosDeSeguranca } from '../server/csp.ts';

const SAIDA = '.vercel/output';
const FUNCAO = `${SAIDA}/functions/api.func`;

rmSync(SAIDA, { recursive: true, force: true });

await build({ build: { outDir: `${SAIDA}/static` } });

await build({
  configFile: false,
  publicDir: false,
  ssr: { noExternal: true },
  build: {
    ssr: 'server/vercel.ts',
    outDir: FUNCAO,
    target: 'node24',
    rolldownOptions: {
      // O "pg" só procura estes dois em ambientes que não são o nosso.
      external: [...builtinModules, /^node:/, 'pg-native', 'cloudflare:sockets'],
      output: { entryFileNames: 'index.mjs', codeSplitting: false },
    },
  },
});

gravar(`${FUNCAO}/.vc-config.json`, {
  runtime: 'nodejs24.x',
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  maxDuration: 15,
  regions: ['gru1'], // São Paulo
});

gravar(`${SAIDA}/config.json`, {
  version: 3,
  routes: [
    { src: '/.*', headers: cabecalhosDeSeguranca(process.env.PAINEL_ORIGEM), continue: true },
    { src: '/assets/.*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
    { src: '/api/.*', dest: '/api' },
    { handle: 'filesystem' },
    // Endereço sem extensão é tela do React.
    { src: '/[^.]*', dest: '/index.html' },
  ],
});

function gravar(arquivo: string, conteudo: object) {
  writeFileSync(arquivo, JSON.stringify(conteudo, null, 2));
}
