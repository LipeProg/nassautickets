import { consultarAtual, consultarPorSenha, transicionarAtendimento } from '../services/atendimentos.service.js';
import { identificador } from '../utils/validacao.js';

export async function consultarAtendimentoAtual(request, response) {
  const atendimento = await consultarAtual(request.auth.atendente.id);
  if (!atendimento) return response.status(204).end();
  return response.json(atendimento);
}

export async function consultarAtendimentoPorSenha(request, response) {
  const senhaId = identificador(request.params.senhaId, 'senhaId');
  const atendimento = await consultarPorSenha(senhaId, request.auth.atendente.id);
  return response.set('Cache-Control', 'no-store').json(atendimento);
}

export function executarTransicao(acao) {
  return async (request, response) => {
    const senhaId = identificador(request.params.senhaId, 'senhaId');
    const atendimento = await transicionarAtendimento(senhaId, request.auth, acao);
    response.json(atendimento);
  };
}
