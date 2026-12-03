import * as guiches from '../services/guiches.service.js';
import { identificador } from '../utils/validacao.js';

export async function listar(_request, response) {
  response.json(await guiches.listarGuiches());
}

export async function listarDisponiveis(_request, response) {
  response.json(await guiches.listarGuiches({ apenasAtivos: true }));
}

export async function consultar(request, response) {
  response.json(await guiches.consultarGuiche(identificador(request.params.id)));
}

export async function cadastrar(request, response) {
  response.status(201).json(await guiches.cadastrarGuiche(request.body, request.auth.atendente.id));
}

export async function atualizar(request, response) {
  const id = identificador(request.params.id);
  response.json(await guiches.alterarGuiche(id, request.body, request.auth.atendente.id));
}

export async function desativar(request, response) {
  await guiches.alterarGuiche(identificador(request.params.id), { ativo: false }, request.auth.atendente.id);
  response.sendStatus(204);
}
