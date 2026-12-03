import { pool } from '../config/database.js';

export async function garantirExpediente(conexao, dataOperacional) {
  await conexao.execute(
    `INSERT INTO expediente (data_operacional, proximo_grupo) VALUES (?, 'SP')
     ON DUPLICATE KEY UPDATE data_operacional = expediente.data_operacional`,
    [dataOperacional],
  );
}

export async function bloquearExpediente(conexao, dataOperacional) {
  const [[expediente]] = await conexao.execute(
    `SELECT proximo_grupo, fechamento_processado_em
     FROM expediente WHERE data_operacional = ? FOR UPDATE`,
    [dataOperacional],
  );
  return expediente;
}

export async function atualizarProximoGrupo(conexao, dataOperacional, grupo) {
  await conexao.execute(
    'UPDATE expediente SET proximo_grupo = ? WHERE data_operacional = ?',
    [grupo, dataOperacional],
  );
}

export async function listarFechamentosPendentes({ dataOperacional, encerradoHoje }) {
  const [expedientes] = await pool.execute(
    `SELECT CAST(data_operacional AS CHAR) AS dataOperacional
     FROM expediente
     WHERE fechamento_processado_em IS NULL
       AND (data_operacional < ? OR (data_operacional = ? AND ? = TRUE))
     ORDER BY data_operacional`,
    [dataOperacional, dataOperacional, encerradoHoje],
  );
  return expedientes;
}

export async function registrarFechamento(conexao, dataOperacional, instante) {
  await conexao.execute(
    'UPDATE expediente SET fechamento_processado_em = ? WHERE data_operacional = ?',
    [instante, dataOperacional],
  );
}
