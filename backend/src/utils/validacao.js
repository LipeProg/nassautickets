import { ErroHttp } from './erro-http.js';

export function texto(maximo) {
  return (valor, campo) => {
    if (typeof valor !== 'string' || !valor.trim() || [...valor.trim()].length > maximo) {
      throw new ErroHttp(400, `${campo} deve conter de 1 a ${maximo} caracteres.`);
    }
    return valor.trim();
  };
}

export function senha(valor, campo = 'senha', minimo = 8) {
  if (typeof valor !== 'string' || [...valor].length < minimo || Buffer.byteLength(valor) > 72) {
    throw new ErroHttp(400, `${campo} deve ter ao menos ${minimo} caractere(s) e no máximo 72 bytes.`);
  }
  return valor;
}

export function booleano(valor, campo) {
  if (typeof valor !== 'boolean') {
    throw new ErroHttp(400, `${campo} deve ser booleano.`);
  }
  return valor;
}

export function identificador(valor, campo = 'id') {
  const id = Number.isSafeInteger(valor) ? String(valor) : valor;
  if (typeof id !== 'string' || !/^[1-9]\d{0,19}$/.test(id) || BigInt(id) > 18446744073709551615n) {
    throw new ErroHttp(400, `${campo} deve ser um identificador inteiro positivo.`);
  }
  return id;
}

export function validarCampos(dados, regras, { parcial = false } = {}) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new ErroHttp(400, 'Envie um objeto JSON.');
  }

  const campos = Object.keys(dados);
  if (!campos.length || campos.some((campo) => !Object.hasOwn(regras, campo))) {
    throw new ErroHttp(400, 'Envie apenas os campos previstos para esta operação.');
  }

  return Object.fromEntries(Object.entries(regras)
    .filter(([campo]) => !parcial || Object.hasOwn(dados, campo))
    .map(([campo, validar]) => [campo, validar(dados[campo], campo)]));
}
