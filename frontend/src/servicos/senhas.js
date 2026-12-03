import { requisitarApi } from './api.js';

export const tiposSenha = {
  SP: 'Senha prioritária',
  SE: 'Retirada de exames',
  SG: 'Atendimento geral',
};

export function emitirSenha(tipo, chave, signal) {
  return requisitarApi('/senhas', {
    metodo: 'POST',
    corpo: { tipo },
    cabecalhos: { 'Idempotency-Key': chave },
    signal,
  });
}

export function obterSequencia(codigo) {
  return codigo.slice(-3);
}
