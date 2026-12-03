import { consultarAuditoria, consultarRelatorio } from '../services/relatorios.service.js';

export async function diario(request, response) {
  response.json(await consultarRelatorio(request.query, 'data'));
}

export async function mensal(request, response) {
  response.json(await consultarRelatorio(request.query, 'mes'));
}

export async function auditoria(request, response) {
  response.json(await consultarAuditoria(request.query));
}
