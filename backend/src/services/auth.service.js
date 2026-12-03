import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { buscarAtendentePorLogin } from '../repositories/atendentes.repository.js';
import { ErroHttp } from '../utils/erro-http.js';
import { compararSenha, gerarHash } from '../utils/senhas.js';
import { identificador, senha, texto, validarCampos } from '../utils/validacao.js';
import { apresentarAtendente } from './atendentes.service.js';
import { consultarGuiche } from './guiches.service.js';

const emissor = 'nassautickets';
const audiencia = 'nassautickets-api';
const duracaoToken = 60 * 60;
let hashFicticio;

function obterChaveJwt() {
  if (typeof env.jwtSecret !== 'string' || Buffer.byteLength(env.jwtSecret.trim()) < 32) {
    throw new Error('Configure JWT_SECRET com pelo menos 32 bytes aleatórios.');
  }
  return env.jwtSecret;
}

function emitirToken(atendenteId, exp, guicheId = null) {
  return jwt.sign({ exp, guicheId }, obterChaveJwt(), {
    algorithm: 'HS256',
    issuer: emissor,
    audience: audiencia,
    subject: atendenteId,
  });
}

export function verificarToken(token) {
  const chave = obterChaveJwt();
  try {
    const sessao = jwt.verify(token, chave, {
      algorithms: ['HS256'],
      issuer: emissor,
      audience: audiencia,
    });
    if (typeof sessao.sub !== 'string' || !Number.isSafeInteger(sessao.exp)) {
      throw new ErroHttp(401, 'Token inválido.');
    }
    return sessao;
  } catch (erro) {
    if (erro instanceof jwt.JsonWebTokenError) throw new ErroHttp(401, 'Token inválido ou expirado.');
    throw erro;
  }
}

export async function realizarLogin(dados) {
  const credenciais = validarCampos(dados, {
    login: texto(120),
    senha: (valor) => senha(valor, 'senha', 1),
  });
  const atendente = await buscarAtendentePorLogin(credenciais.login);
  const hash = atendente?.senha_hash ?? await (hashFicticio ??= gerarHash('login inexistente'));
  const senhaValida = await compararSenha(credenciais.senha, hash);
  if (!atendente?.ativo || !senhaValida) {
    throw new ErroHttp(401, 'Login ou senha inválidos.');
  }

  const exp = Math.floor(Date.now() / 1000) + duracaoToken;
  return {
    token: emitirToken(String(atendente.id), exp),
    atendente: apresentarAtendente(atendente),
  };
}

export async function vincularGuiche(dados, sessao) {
  const { guicheId } = validarCampos(dados, { guicheId: identificador });
  const guiche = await consultarGuiche(guicheId);
  if (!guiche.ativo) throw new ErroHttp(409, 'O guichê está desativado.');

  return { token: emitirToken(sessao.atendente.id, sessao.exp, guiche.id), guiche };
}
