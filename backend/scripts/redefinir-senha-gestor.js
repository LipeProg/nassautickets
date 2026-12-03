import { readFileSync } from 'node:fs';
import { emTransacao, pool } from '../src/config/database.js';
import { atualizarAtendente, buscarGestor } from '../src/repositories/atendentes.repository.js';
import { registrarEvento } from '../src/repositories/auditoria.repository.js';
import { ErroHttp } from '../src/utils/erro-http.js';
import { gerarHash } from '../src/utils/senhas.js';
import { senha, texto } from '../src/utils/validacao.js';

try {
  if (process.argv.length !== 3 || process.stdin.isTTY) {
    throw new ErroHttp(400, 'Informe o login como argumento e forneça a nova senha pela entrada padrão.');
  }

  const login = texto(120)(process.argv[2], 'login');
  const senhaHash = await gerarHash(senha(readFileSync(0, 'utf8')));

  await emTransacao(async (conexao) => {
    const gestor = await buscarGestor(conexao);
    if (!gestor?.ativo || gestor.login !== login) {
      throw new ErroHttp(404, 'Nenhum gestor ativo encontrado com esse login.');
    }

    await atualizarAtendente(conexao, gestor.id, { senhaHash });
    await registrarEvento(conexao, 'GESTOR_SENHA_REDEFINIDA', { alvoId: gestor.id });
  });

  console.log('Senha do gestor redefinida.');
} catch (erro) {
  console.error(erro instanceof ErroHttp ? erro.message : 'Não foi possível redefinir a senha: ' + (erro.code ?? erro.name));
  process.exitCode = 1;
} finally {
  await pool.end();
}
