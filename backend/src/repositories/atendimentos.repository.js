import { pool } from '../config/database.js';

const detalhesAtendimento = `
  SELECT a.senha_id AS senhaId, s.codigo, s.tipo, s.estado,
         a.atendente_id AS atendenteId, a.guiche_id AS guicheId, g.codigo AS guicheCodigo,
         a.primeira_chamada_em AS primeiraChamadaEm, a.segunda_chamada_em AS segundaChamadaEm,
         a.inicio_em AS inicioEm, a.fim_em AS fimEm
  FROM atendimento a
  JOIN senha s ON s.id = a.senha_id
  JOIN guiche g ON g.id = a.guiche_id`;

const estadosAtivos = "'CHAMADA', 'CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'";

export async function buscarAtendimentoAtual(atendenteId) {
  const [[atendimento]] = await pool.execute(
    `${detalhesAtendimento}
     WHERE a.atendente_id = CAST(? AS UNSIGNED) AND s.estado IN (${estadosAtivos})
     ORDER BY (s.estado = 'EM_ATENDIMENTO') DESC, a.primeira_chamada_em, a.senha_id
     LIMIT 1`,
    [atendenteId],
  );
  return atendimento;
}

export async function buscarAtendimento(senhaId, atendenteId, conexao, { bloquear = Boolean(conexao) } = {}) {
  const [[atendimento]] = await (conexao ?? pool).execute(
    `${detalhesAtendimento}
     WHERE a.senha_id = CAST(? AS UNSIGNED) AND a.atendente_id = CAST(? AS UNSIGNED)
     ${bloquear ? 'FOR UPDATE' : ''}`,
    [senhaId, atendenteId],
  );
  return atendimento;
}

export async function existeAtendimentoOcupando(conexao, {
  atendenteId = null, guicheId = null, apenasIniciados = false,
}) {
  const estados = apenasIniciados ? "'EM_ATENDIMENTO'" : estadosAtivos;
  // A consulta usa a primeira leitura consistente após o bloqueio dos recursos informados.
  const [[ocupado]] = await conexao.execute(
    `SELECT 1 FROM atendimento a
     JOIN senha s ON s.id = a.senha_id
     WHERE (a.atendente_id = CAST(? AS UNSIGNED) OR a.guiche_id = CAST(? AS UNSIGNED))
       AND s.estado IN (${estados})
     LIMIT 1`,
    [atendenteId, guicheId],
  );
  return Boolean(ocupado);
}

export async function existeAtendimentoNoGuiche(conexao, guicheId) {
  const [[atendimento]] = await conexao.execute(
    'SELECT 1 FROM atendimento WHERE guiche_id = CAST(? AS UNSIGNED) LIMIT 1',
    [guicheId],
  );
  return Boolean(atendimento);
}

export async function atualizarAtendimento(conexao, senhaId, estado, horarios) {
  if (Object.keys(horarios).length) {
    await conexao.execute(
      `UPDATE atendimento
       SET segunda_chamada_em = COALESCE(?, segunda_chamada_em),
           inicio_em = COALESCE(?, inicio_em), fim_em = COALESCE(?, fim_em)
       WHERE senha_id = CAST(? AS UNSIGNED)`,
      [horarios.segundaChamadaEm ?? null, horarios.inicioEm ?? null, horarios.fimEm ?? null, senhaId],
    );
  }

  await conexao.execute('UPDATE senha SET estado = ? WHERE id = CAST(? AS UNSIGNED)', [estado, senhaId]);
}
