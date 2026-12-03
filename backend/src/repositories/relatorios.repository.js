import { pool } from '../config/database.js';

const periodoSql = `WITH periodo AS (
  SELECT CAST(? AS DATETIME(6)) AS inicio, CAST(? AS DATETIME(6)) AS fim
)`;

const emitidaNoPeriodo = 's.emitida_em >= p.inicio AND s.emitida_em < p.fim';
const concluida = "s.estado = 'ATENDIDA' AND a.inicio_em IS NOT NULL AND a.fim_em IS NOT NULL";
const atendidaNoPeriodo = `${concluida} AND a.fim_em >= p.inicio AND a.fim_em < p.fim`;
const horariosAtendimento = `
  CASE WHEN ${concluida} THEN a.inicio_em END AS inicioEm,
  CASE WHEN ${concluida} THEN a.fim_em END AS fimEm`;

export async function listarSenhasDoPeriodo({ inicio, fim }) {
  const [senhas] = await pool.execute(
    `${periodoSql}
     SELECT s.codigo, s.tipo, s.emitida_em AS emitidaEm, g.codigo AS guiche,
            ${horariosAtendimento},
            (${emitidaNoPeriodo}) AS emitidaNoPeriodo,
            (${atendidaNoPeriodo}) AS atendidaNoPeriodo
     FROM senha s
     LEFT JOIN atendimento a ON a.senha_id = s.id
     LEFT JOIN guiche g ON g.id = a.guiche_id
     CROSS JOIN periodo p
     WHERE (${emitidaNoPeriodo}) OR (${atendidaNoPeriodo})
     ORDER BY s.emitida_em, s.id`,
    [inicio, fim],
  );
  return senhas;
}

export async function listarAuditoriaDoPeriodo({ inicio, fim }) {
  const [registros] = await pool.execute(
    `${periodoSql}
     SELECT s.codigo AS senha, t.id AS atendenteId, t.nome AS atendenteNome, g.codigo AS guiche,
            a.primeira_chamada_em AS primeiraChamadaEm, a.segunda_chamada_em AS segundaChamadaEm,
            ${horariosAtendimento}
     FROM senha s
     LEFT JOIN atendimento a ON a.senha_id = s.id
     LEFT JOIN atendente t ON t.id = a.atendente_id
     LEFT JOIN guiche g ON g.id = a.guiche_id
     CROSS JOIN periodo p
     WHERE (${emitidaNoPeriodo})
        OR (a.primeira_chamada_em >= p.inicio AND a.primeira_chamada_em < p.fim)
        OR (a.segunda_chamada_em >= p.inicio AND a.segunda_chamada_em < p.fim)
        OR (a.inicio_em >= p.inicio AND a.inicio_em < p.fim)
        OR (a.fim_em >= p.inicio AND a.fim_em < p.fim)
     ORDER BY s.emitida_em, s.id`,
    [inicio, fim],
  );
  return registros;
}
