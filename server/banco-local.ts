import { mkdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import type { Banco, Linha } from './banco.ts';

/** Postgres dentro do próprio Node, para o computador e os testes. Sem pasta, fica na memória. */
export async function bancoLocal(pasta?: string): Promise<Banco> {
  if (pasta) mkdirSync(pasta, { recursive: true });
  const pg = await PGlite.create(pasta);
  return {
    consultar: async (sql, valores) => (await pg.query<Linha>(sql, valores)).rows,
    transacao: (fazer) => pg.transaction((tx) => fazer(async (sql, valores) => (await tx.query<Linha>(sql, valores)).rows)),
    fechar: () => pg.close(),
  };
}
