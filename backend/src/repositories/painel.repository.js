import { pool } from '../config/database.js';

const tiposDeChamada = "'SENHA_CHAMADA', 'SENHA_RECHAMADA'";

export async function consultarCursorInicial() {
  const [[evento]] = await pool.execute(
    `SELECT CAST(id AS CHAR) AS cursorId
     FROM evento_auditoria
     WHERE tipo IN (${tiposDeChamada})
     ORDER BY id DESC
     LIMIT 1`,
  );
  return evento?.cursorId ?? '0';
}

export async function listarChamadasApos(cursor) {
  const [eventos] = await pool.execute(
    `SELECT CAST(e.id AS CHAR) AS cursorId, s.codigo, s.tipo, g.codigo AS guiche,
            CASE WHEN e.tipo = 'SENHA_CHAMADA' THEN a.primeira_chamada_em
                 ELSE a.segunda_chamada_em END AS chamadaEm,
            CASE WHEN e.tipo = 'SENHA_CHAMADA' THEN 1 ELSE 2 END AS tentativa
     FROM evento_auditoria e
     JOIN atendimento a ON a.senha_id = e.senha_id
     JOIN senha s ON s.id = a.senha_id
     JOIN guiche g ON g.id = a.guiche_id
     WHERE e.id > CAST(? AS UNSIGNED) AND e.tipo IN (${tiposDeChamada})
     ORDER BY e.id
     LIMIT 100`,
    [cursor],
  );
  return eventos;
}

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
