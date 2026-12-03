import { ErroHttp } from '../utils/erro-http.js';

export function tratarErros(erro, _request, response, next) {
  if (response.headersSent) return next(erro);
  if (erro instanceof ErroHttp) return response.status(erro.status).json({ erro: erro.message });
  if (erro.type === 'entity.parse.failed') return response.status(400).json({ erro: 'JSON inválido.' });
  if (erro.type === 'entity.too.large') return response.status(413).json({ erro: 'Corpo da requisição muito grande.' });

  console.error('Erro interno da API:', erro.code ?? erro.name);
  return response.status(500).json({ erro: 'Erro interno da API.' });
}
