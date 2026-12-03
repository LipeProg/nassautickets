import * as fila from '../services/fila.service.js';

export async function emitirSenha(request, response) {
  response.status(201).json(await fila.emitirSenha(request.body, request.get('Idempotency-Key')));
}

export async function chamarProximaSenha(request, response) {
  const senha = await fila.chamarProximaSenha(request.auth);
  if (!senha) return response.status(204).end();
  return response.json(senha);
}
