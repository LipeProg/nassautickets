export async function registrarEvento(conexao, tipo, { atorId, alvoId, guicheId, senhaId } = {}) {
  await conexao.execute(
    `INSERT INTO evento_auditoria (tipo, ocorrido_em, atendente_ator_id, atendente_alvo_id, guiche_id, senha_id)
     VALUES (?, UTC_TIMESTAMP(6), ?, ?, ?, ?)`,
    [tipo, atorId ?? null, alvoId ?? null, guicheId ?? null, senhaId ?? null],
  );
}
