import { emTransacao } from '../config/database.js';
import * as atendentes from '../repositories/atendentes.repository.js';
import { existeAtendimentoOcupando } from '../repositories/atendimentos.repository.js';
import { registrarEvento } from '../repositories/auditoria.repository.js';
import { ErroHttp } from '../utils/erro-http.js';
import { gerarHash } from '../utils/senhas.js';
import { booleano, senha, texto, validarCampos } from '../utils/validacao.js';

const cadastro = { nome: texto(120), login: texto(120), senha };

export function apresentarAtendente(atendente) {
  return {
    id: String(atendente.id),
    nome: atendente.nome,
    login: atendente.login,
    ativo: Boolean(atendente.ativo),
    gestor: atendente.marca_gestor === 1,
  };
}

function tratarConflito(erro) {
  if (erro.code === 'ER_DUP_ENTRY') {
    const mensagem = erro.sqlMessage?.includes('uq_atendente_gestor')
      ? 'Já existe um gestor cadastrado.'
      : 'O login já está em uso.';
    throw new ErroHttp(409, mensagem);
  }
  throw erro;
}

export async function listarAtendentes() {
  return (await atendentes.listarAtendentes()).map(apresentarAtendente);
}

export async function consultarAtendente(id) {
  const atendente = await atendentes.buscarAtendente(id);
  if (!atendente) throw new ErroHttp(404, 'Atendente não encontrado.');
  return apresentarAtendente(atendente);
}

export async function cadastrarAtendente(dados, { atorId, gestor = false }) {
  const { nome, login, senha } = validarCampos(dados, cadastro);
  const senhaHash = await gerarHash(senha);

  try {
    return await emTransacao(async (conexao) => {
      const id = await atendentes.inserirAtendente(conexao, { nome, login, senhaHash, gestor });
      const tipo = gestor ? 'GESTOR_CADASTRADO' : 'ATENDENTE_CADASTRADO';
      await registrarEvento(conexao, tipo, { atorId, alvoId: id });
      return apresentarAtendente(await atendentes.buscarAtendente(id, conexao));
    });
  } catch (erro) {
    tratarConflito(erro);
  }
}

export async function alterarAtendente(id, dados, atorId) {
  const { senha, ...alteracoes } = validarCampos(dados, { ...cadastro, ativo: booleano }, { parcial: true });
  if (senha !== undefined) alteracoes.senhaHash = await gerarHash(senha);

  try {
    return await emTransacao(async (conexao) => {
      const atual = await atendentes.buscarAtendente(id, conexao);
      if (!atual) throw new ErroHttp(404, 'Atendente não encontrado.');
      if (atual.marca_gestor === 1 && alteracoes.ativo === false) {
        throw new ErroHttp(409, 'O gestor em exercício não pode ser desativado.');
      }
      if (alteracoes.ativo === false && await existeAtendimentoOcupando(conexao, { atendenteId: id })) {
        throw new ErroHttp(409, 'O atendente tem um atendimento ativo. Encerre-o antes de desativar o cadastro.');
      }

      await atendentes.atualizarAtendente(conexao, id, alteracoes);
      const atualizado = await atendentes.buscarAtendente(id, conexao);
      let tipo = 'ATENDENTE_ATUALIZADO';
      if (atual.ativo !== atualizado.ativo) {
        tipo = atualizado.ativo ? 'ATENDENTE_REATIVADO' : 'ATENDENTE_DESATIVADO';
      }
      await registrarEvento(conexao, tipo, { atorId, alvoId: id });
      return apresentarAtendente(atualizado);
    });
  } catch (erro) {
    tratarConflito(erro);
  }
}
