import * as atendentes from '../services/atendentes.service.js';
import { identificador } from '../utils/validacao.js';

export async function listar(_request, response) {
  response.json(await atendentes.listarAtendentes());
}

export async function consultar(request, response) {
  response.json(await atendentes.consultarAtendente(identificador(request.params.id)));
}

export async function cadastrar(request, response) {
  const atendente = await atendentes.cadastrarAtendente(request.body, { atorId: request.auth.atendente.id });
  response.status(201).json(atendente);
}

export async function atualizar(request, response) {
  const id = identificador(request.params.id);
  response.json(await atendentes.alterarAtendente(id, request.body, request.auth.atendente.id));
}

export async function desativar(request, response) {
  await atendentes.alterarAtendente(identificador(request.params.id), { ativo: false }, request.auth.atendente.id);
  response.sendStatus(204);
}
