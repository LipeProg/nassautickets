const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export class ErroApi extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
  }
}

export async function requisitarApi(caminho, { metodo = 'GET', corpo, token, signal, cabecalhos } = {}) {
  const headers = new Headers(cabecalhos);
  headers.set('Accept', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (corpo !== undefined) headers.set('Content-Type', 'application/json');

  const resposta = await fetch(`${apiUrl}/${caminho.replace(/^\/+/, '')}`, {
    method: metodo,
    headers,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    signal,
  });

  if (resposta.status === 204) return null;

  const tipo = resposta.headers.get('Content-Type');
  const dados = tipo?.includes('application/json') ? await resposta.json() : null;
  if (!resposta.ok) {
    throw new ErroApi(resposta.status, dados?.erro ?? `A API respondeu com HTTP ${resposta.status}.`);
  }

  return dados;
}
