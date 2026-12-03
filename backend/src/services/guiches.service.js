import { emTransacao } from '../config/database.js';
import { registrarEvento } from '../repositories/auditoria.repository.js';
import * as guiches from '../repositories/guiches.repository.js';
import { ErroHttp } from '../utils/erro-http.js';
import { booleano, texto, validarCampos } from '../utils/validacao.js';

const cadastro = { codigo: texto(20) };

function apresentarGuiche(guiche) {
  return { id: String(guiche.id), codigo: guiche.codigo, ativo: Boolean(guiche.ativo) };
}

function tratarConflito(erro) {
  if (erro.code === 'ER_DUP_ENTRY') throw new ErroHttp(409, 'O código do guichê já está em uso.');
  throw erro;
}

export async function listarGuiches(opcoes) {
  return (await guiches.listarGuiches(opcoes)).map(apresentarGuiche);
}

export async function consultarGuiche(id, conexao) {
  const guiche = await guiches.buscarGuiche(id, conexao);
  if (!guiche) throw new ErroHttp(404, 'Guichê não encontrado.');
  return apresentarGuiche(guiche);
}

export async function cadastrarGuiche(dados, atorId) {
  const { codigo } = validarCampos(dados, cadastro);
  try {
    return await emTransacao(async (conexao) => {
      const id = await guiches.inserirGuiche(conexao, codigo);
      await registrarEvento(conexao, 'GUICHE_CADASTRADO', { atorId, guicheId: id });
      return consultarGuiche(id, conexao);
    });
  } catch (erro) {
    tratarConflito(erro);
  }
}

export async function alterarGuiche(id, dados, atorId) {
  const alteracoes = validarCampos(dados, { ...cadastro, ativo: booleano }, { parcial: true });
  try {
    return await emTransacao(async (conexao) => {
      const atual = await consultarGuiche(id, conexao);
      await guiches.atualizarGuiche(conexao, id, alteracoes);
      const atualizado = await consultarGuiche(id, conexao);
      let tipo = 'GUICHE_ATUALIZADO';
      if (atual.ativo !== atualizado.ativo) {
        tipo = atualizado.ativo ? 'GUICHE_REATIVADO' : 'GUICHE_DESATIVADO';
      }
      await registrarEvento(conexao, tipo, { atorId, guicheId: id });
      return atualizado;
    });
  } catch (erro) {
    tratarConflito(erro);
  }
}
