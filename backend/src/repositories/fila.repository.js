export async function bloquearSequencia(conexao, dataOperacional, tipo) {
  await conexao.execute(
    `INSERT INTO sequencia_senha (data_operacional, tipo, ultima_sequencia)
     VALUES (?, ?, 0) ON DUPLICATE KEY UPDATE ultima_sequencia = sequencia_senha.ultima_sequencia`,
    [dataOperacional, tipo],
  );
  const [[contador]] = await conexao.execute(
    `SELECT ultima_sequencia FROM sequencia_senha
     WHERE data_operacional = ? AND tipo = ? FOR UPDATE`,
    [dataOperacional, tipo],
  );
  return contador.ultima_sequencia;
}

export async function atualizarSequencia(conexao, dataOperacional, tipo, sequencia) {
  await conexao.execute(
    'UPDATE sequencia_senha SET ultima_sequencia = ? WHERE data_operacional = ? AND tipo = ?',
    [sequencia, dataOperacional, tipo],
  );
}

export async function inserirSenha(conexao, { dataOperacional, tipo, sequencia, codigo, emitidaEm }) {
  const [resultado] = await conexao.execute(
    `INSERT INTO senha (data_operacional, tipo, sequencia, codigo, emitida_em, estado)
     VALUES (?, ?, ?, ?, ?, 'AGUARDANDO')`,
    [dataOperacional, tipo, sequencia, codigo, emitidaEm],
  );
  return String(resultado.insertId);
}

export async function buscarPrimeiraPorTipo(conexao, dataOperacional, tipo) {
  const [[senha]] = await conexao.execute(
    `SELECT id, codigo, tipo, emitida_em AS emitidaEm
     FROM senha
     WHERE data_operacional = ? AND tipo = ? AND estado = 'AGUARDANDO' AND descartada_em IS NULL
     ORDER BY emitida_em, sequencia
     LIMIT 1 FOR UPDATE`,
    [dataOperacional, tipo],
  );
  return senha;
}

export async function registrarPrimeiraChamada(conexao, { senhaId, atendenteId, guicheId, chamadaEm }) {
  await conexao.execute(
    `INSERT INTO atendimento (senha_id, atendente_id, guiche_id, primeira_chamada_em)
     VALUES (?, ?, ?, ?)`,
    [senhaId, atendenteId, guicheId, chamadaEm],
  );
  await conexao.execute(
    "UPDATE senha SET estado = 'CHAMADA' WHERE id = CAST(? AS UNSIGNED)",
    [senhaId],
  );
}

export async function descartarSenhasEmEspera(conexao, dataOperacional, instante) {
  const filtro = "data_operacional = ? AND estado = 'AGUARDANDO' AND descartada_em IS NULL";

  await conexao.execute(
    `INSERT INTO evento_auditoria (tipo, ocorrido_em, senha_id)
     SELECT 'SENHA_DESCARTADA_EXPEDIENTE', ?, id FROM senha WHERE ${filtro}`,
    [instante, dataOperacional],
  );
  await conexao.execute(
    `UPDATE senha SET descartada_em = ? WHERE ${filtro}`,
    [instante, dataOperacional],
  );
}
