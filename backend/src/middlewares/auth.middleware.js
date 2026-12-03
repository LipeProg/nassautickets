import { buscarAtendente } from '../repositories/atendentes.repository.js';
import { buscarGuiche } from '../repositories/guiches.repository.js';
import { apresentarAtendente } from '../services/atendentes.service.js';
import { verificarToken } from '../services/auth.service.js';
import { ErroHttp } from '../utils/erro-http.js';

export async function autenticar(request, _response, next) {
  const bearer = /^Bearer (\S+)$/i.exec(request.get('authorization') ?? '');
  if (!bearer) throw new ErroHttp(401, 'Informe o token Bearer.');

  const sessao = verificarToken(bearer[1]);
  const atendente = await buscarAtendente(sessao.sub);
  if (!atendente?.ativo) throw new ErroHttp(401, 'Acesso do atendente indisponível.');

  const guiche = sessao.guicheId ? await buscarGuiche(sessao.guicheId) : null;
  request.auth = {
    atendente: apresentarAtendente(atendente),
    guicheId: guiche?.ativo ? String(guiche.id) : null,
    exp: sessao.exp,
  };
  next();
}

export function exigirGestor(request, _response, next) {
  if (!request.auth.atendente.gestor) throw new ErroHttp(403, 'Acesso exclusivo do gestor.');
  next();
}
