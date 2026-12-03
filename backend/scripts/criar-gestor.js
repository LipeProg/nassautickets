import { pool } from '../src/config/database.js';
import { buscarGestor } from '../src/repositories/atendentes.repository.js';
import { cadastrarAtendente } from '../src/services/atendentes.service.js';
import { ErroHttp } from '../src/utils/erro-http.js';

try {
  if (await buscarGestor()) {
    throw new ErroHttp(409, 'Já existe um gestor. Para recuperar o acesso, use npm run redefinir-senha-gestor.');
  }

  const { GESTOR_NOME: nome, GESTOR_LOGIN: login, GESTOR_SENHA: senha } = process.env;
  if (!nome || !login || !senha) {
    throw new ErroHttp(400, 'Preencha GESTOR_NOME, GESTOR_LOGIN e GESTOR_SENHA.');
  }

  const gestor = await cadastrarAtendente({ nome, login, senha }, { gestor: true });
  console.log('Primeiro gestor cadastrado. ID:', gestor.id);
} catch (erro) {
  console.error(erro instanceof ErroHttp ? erro.message : 'Não foi possível cadastrar o gestor: ' + (erro.code ?? erro.name));
  process.exitCode = 1;
} finally {
  await pool.end();
}
