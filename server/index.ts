// O sistema no computador. Na Vercel a entrada é o vercel.ts.
import { createServer } from 'node:http';
import { join } from 'node:path';
import pg from 'pg';
import { criarAtendente } from './app.ts';
import { bancoLocal } from './banco-local.ts';
import { bancoPostgres } from './banco.ts';
import { Sorteio } from './sorteio.ts';

const raiz = join(import.meta.dirname, '..');
const senha = process.env.ADMIN_SENHA ?? '';
const porta = Number(process.env.PORT ?? 3080);
const host = process.env.HOST ?? '127.0.0.1';

if (senha.length < 8) {
  console.error('Defina ADMIN_SENHA no .env (8 caracteres ou mais): é a senha do painel da organização.');
  process.exit(1);
}

// Sem DATABASE_URL, o banco é um Postgres embutido na pasta dados.
const url = process.env.DATABASE_URL;
const banco = url
  ? bancoPostgres(new pg.Pool({ connectionString: url, max: 5 }))
  : await bancoLocal(join(process.env.DADOS_DIR ?? join(raiz, 'dados'), 'postgres'));

const app = createServer(
  criarAtendente({
    sorteio: new Sorteio(banco),
    senha,
    site: join(raiz, 'dist'),
    painelOrigem: process.env.PAINEL_ORIGEM || undefined,
  }),
);

app.listen(porta, host, () => console.log(`Confra no ar em http://${host}:${porta}`));

for (const sinal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sinal, () => {
    app.close();
    app.closeAllConnections();
    void banco.fechar().finally(() => process.exit(0));
  });
}
