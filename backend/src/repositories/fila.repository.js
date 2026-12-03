export async function reservarEmissao(conexao, chave) {
  // O upsert bloqueia a chave até a transação confirmar ou reverter a emissão.
  await conexao.execute(
    `INSERT INTO emissao_idempotente (chave) VALUES (?)
     ON DUPLICATE KEY UPDATE chave = emissao_idempotente.chave`,
    [chave],
  );
  const [[senha]] = await conexao.execute(
    `SELECT CAST(s.id AS CHAR) AS id, s.codigo, s.tipo,
            CAST(s.data_operacional AS CHAR) AS dataOperacional, s.emitida_em AS emitidaEm
     FROM emissao_idempotente e
     JOIN senha s ON s.id = e.senha_id
     WHERE e.chave = ?`,
    [chave],
  );
  return senha;
}

export async function vincularEmissao(conexao, chave, senhaId) {
  await conexao.execute(
    'UPDATE emissao_idempotente SET senha_id = ? WHERE chave = ?',
    [senhaId, chave],
  );
}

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
     VALUES (?, ?, ?, ?, ?, 'EMITIDA')`,
    [dataOperacional, tipo, sequencia, codigo, emitidaEm],
  );
  return String(resultado.insertId);
}

export async function colocarSenhaEmEspera(conexao, senhaId) {
  const [resultado] = await conexao.execute(
    "UPDATE senha SET estado = 'AGUARDANDO' WHERE id = CAST(? AS UNSIGNED) AND estado = 'EMITIDA'",
    [senhaId],
  );
  if (resultado.affectedRows !== 1) throw new Error('Falha ao incluir a senha emitida na fila.');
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
