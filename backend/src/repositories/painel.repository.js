import { pool } from '../config/database.js';

export async function listarUltimasChamadas() {
  const [chamadas] = await pool.execute(
    `SELECT s.codigo, s.tipo, g.codigo AS guiche, c.chamadaEm, c.tentativa
     FROM (
       SELECT senha_id, guiche_id, primeira_chamada_em AS chamadaEm, 1 AS tentativa
       FROM atendimento
       UNION ALL
       SELECT senha_id, guiche_id, segunda_chamada_em AS chamadaEm, 2 AS tentativa
       FROM atendimento
       WHERE segunda_chamada_em IS NOT NULL
     ) c
     JOIN senha s ON s.id = c.senha_id
     JOIN guiche g ON g.id = c.guiche_id
     ORDER BY c.chamadaEm DESC, c.tentativa DESC, c.senha_id DESC
     LIMIT 5`,
  );
  return chamadas;
}
