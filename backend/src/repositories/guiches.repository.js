import { pool } from '../config/database.js';

export async function listarGuiches({ apenasAtivos = false } = {}) {
  const [guiches] = await pool.execute(
    `SELECT id, codigo, ativo FROM guiche ${apenasAtivos ? 'WHERE ativo = TRUE' : ''} ORDER BY id`,
  );
  return guiches;
}

export async function buscarGuiche(id, conexao) {
  const [guiches] = await (conexao ?? pool).execute(
    `SELECT id, codigo, ativo FROM guiche WHERE id = CAST(? AS UNSIGNED)${conexao ? ' FOR UPDATE' : ''}`,
    [id],
  );
  return guiches[0];
}

export async function inserirGuiche(conexao, codigo) {
  const [resultado] = await conexao.execute('INSERT INTO guiche (codigo) VALUES (?)', [codigo]);
  return String(resultado.insertId);
}

export async function atualizarGuiche(conexao, id, { codigo, ativo }) {
  await conexao.execute(
    'UPDATE guiche SET codigo = COALESCE(?, codigo), ativo = COALESCE(?, ativo) WHERE id = CAST(? AS UNSIGNED)',
    [codigo ?? null, ativo ?? null, id],
  );
}
