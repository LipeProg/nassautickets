export function ordemTiposDaVez(proximoGrupo) {
  return proximoGrupo === 'SE_SG' ? ['SE', 'SG', 'SP'] : ['SP', 'SE', 'SG'];
}

export function proximoGrupoDaChamada(tipoChamado) {
  // Ao chamar do grupo alternativo, a vez continua sendo do grupo que estava vazio.
  return tipoChamado === 'SP' ? 'SE_SG' : 'SP';
}
