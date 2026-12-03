import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  ...env.db,
  timezone: 'Z',
  supportBigNumbers: true,
  bigNumberStrings: true,
  connectionLimit: 10,
  connectTimeout: 3000,
  waitForConnections: false,
});

export async function emTransacao(operacao) {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();
    const resultado = await operacao(conexao);
    await conexao.commit();
    return resultado;
  } catch (erro) {
    try {
      await conexao.rollback();
    } catch {
      conexao.destroy();
    }
    throw erro;
  } finally {
    conexao.release();
  }
}
