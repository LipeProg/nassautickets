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

const bloqueioChamadas = `nassauTickets:chamadas:${env.db.database}`.slice(0, 64);

export async function emTransacao(operacao, { serializarChamadas = false } = {}) {
  const conexao = await pool.getConnection();
  let bloqueioAdquirido = false;

  try {
    if (serializarChamadas) {
      // O bloqueio precisa sobreviver até o commit para preservar a ordem dos IDs de chamada.
      const [[{ adquirido }]] = await conexao.execute('SELECT GET_LOCK(?, 5) AS adquirido', [bloqueioChamadas]);
      if (Number(adquirido) !== 1) throw new Error('Não foi possível reservar o registro da chamada.');
      bloqueioAdquirido = true;
    }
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
    try {
      if (bloqueioAdquirido) await conexao.execute('SELECT RELEASE_LOCK(?)', [bloqueioChamadas]);
      conexao.release();
    } catch {
      conexao.destroy();
    }
  }
}
