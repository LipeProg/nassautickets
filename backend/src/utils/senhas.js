import bcrypt from 'bcrypt';
import { env } from '../config/env.js';

export function gerarHash(senha) {
  if (!Number.isInteger(env.bcryptCost) || env.bcryptCost < 10 || env.bcryptCost > 15) {
    throw new Error('BCRYPT_COST deve ser um inteiro entre 10 e 15.');
  }
  return bcrypt.hash(senha, env.bcryptCost);
}

export function compararSenha(senha, hash) {
  return bcrypt.compare(senha, hash);
}
