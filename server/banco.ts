import type { Pool } from 'pg';

export type Linha = Record<string, unknown>;
export type Consulta = (sql: string, valores?: unknown[]) => Promise<Linha[]>;

/** O que o sorteio precisa do banco. Na Vercel é Postgres; no computador, um Postgres embutido. */
export interface Banco {
  consultar: Consulta;
  transacao<T>(fazer: (consultar: Consulta) => Promise<T>): Promise<T>;
  fechar(): Promise<void>;
}

export function bancoPostgres(pool: Pool): Banco {
  // Conexão parada que cai não pode derrubar o processo: a próxima abre outra.
  pool.on('error', (erro) => console.error('Conexão com o banco caiu:', erro.message));
  return {
    consultar: async (sql, valores) => (await pool.query(sql, valores)).rows,
    async transacao(fazer) {
      const conexao = await pool.connect();
      let falhou = false;
      try {
        await conexao.query('BEGIN');
        const resultado = await fazer(async (sql, valores) => (await conexao.query(sql, valores)).rows);
        await conexao.query('COMMIT');
        return resultado;
      } catch (erro) {
        falhou = true;
        await conexao.query('ROLLBACK').catch(() => {});
        throw erro;
      } finally {
        // Depois de um erro a conexão pode estar ruim: não volta para a fila.
        conexao.release(falhou);
      }
    },
    fechar: () => pool.end(),
  };
}
