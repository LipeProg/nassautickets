import { pool } from '../config/database.js';

const colunas = 'id, nome, login, ativo, marca_gestor';

export async function listarAtendentes() {
  const [atendentes] = await pool.execute(`SELECT ${colunas} FROM atendente ORDER BY id`);
  return atendentes;
}

export async function buscarAtendente(id, conexao) {
  const [atendentes] = await (conexao ?? pool).execute(
    `SELECT ${colunas} FROM atendente WHERE id = CAST(? AS UNSIGNED)${conexao ? ' FOR UPDATE' : ''}`,
    [id],
  );
  return atendentes[0];
}

export async function buscarAtendentePorLogin(login) {
  const [atendentes] = await pool.execute(
    `SELECT ${colunas}, senha_hash FROM atendente WHERE login = ?`,
    [login],
  );
  return atendentes[0];
}

export async function buscarGestor(conexao) {
  const [gestores] = await (conexao ?? pool).execute(
    `SELECT id, login, ativo FROM atendente WHERE marca_gestor = ?${conexao ? ' FOR UPDATE' : ''}`,
    [1],
  );
  return gestores[0];
}

export async function inserirAtendente(conexao, { nome, login, senhaHash, gestor = false }) {
  const [resultado] = await conexao.execute(
    'INSERT INTO atendente (nome, login, senha_hash, marca_gestor) VALUES (?, ?, ?, ?)',
    [nome, login, senhaHash, gestor ? 1 : null],
  );
  return String(resultado.insertId);
}

export async function atualizarAtendente(conexao, id, { nome, login, senhaHash, ativo }) {
  await conexao.execute(
    `UPDATE atendente
     SET nome = COALESCE(?, nome), login = COALESCE(?, login),
         senha_hash = COALESCE(?, senha_hash), ativo = COALESCE(?, ativo)
     WHERE id = CAST(? AS UNSIGNED)`,
    [nome ?? null, login ?? null, senhaHash ?? null, ativo ?? null, id],
  );
}
