// A função da Vercel: atende /api. O site, quem serve é a própria Vercel.
import type { RequestListener } from 'node:http';
import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';
import { criarAtendente } from './app.ts';
import { bancoPostgres } from './banco.ts';
import { Sorteio } from './sorteio.ts';

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
const senha = process.env.ADMIN_SENHA ?? '';

function montar(): RequestListener {
  if (!url || senha.length < 8) {
    const falta = url ? 'a senha do painel (ADMIN_SENHA, com 8 caracteres ou mais)' : 'o banco de dados';
    console.error(`Configuração incompleta na Vercel: falta ${falta}.`);
    return (_req, res) => {
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ erro: 'config', mensagem: `O sistema ainda não está pronto: falta configurar ${falta}.` }));
    };
  }
  const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  attachDatabasePool(pool);
  return criarAtendente({ sorteio: new Sorteio(bancoPostgres(pool)), senha });
}

export default montar();
