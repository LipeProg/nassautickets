import { emTransacao } from '../config/database.js';
import { env } from '../config/env.js';
import { existeAtendimentoOcupando } from '../repositories/atendimentos.repository.js';
import { buscarAtendente } from '../repositories/atendentes.repository.js';
import { registrarEvento } from '../repositories/auditoria.repository.js';
import * as expedientes from '../repositories/expediente.repository.js';
import * as fila from '../repositories/fila.repository.js';
import { buscarGuiche } from '../repositories/guiches.repository.js';
import { ErroHttp } from '../utils/erro-http.js';
import { exigirExpedienteAberto, obterHorarioOperacional } from '../utils/expediente.js';
import { ordemTiposDaVez, proximoGrupoDaChamada } from '../utils/prioridade-fila.js';
import { validarCampos } from '../utils/validacao.js';

function validarTipo(tipo) {
  if (!['SP', 'SE', 'SG'].includes(tipo)) {
    throw new ErroHttp(400, 'O tipo da senha deve ser SP, SE ou SG.');
  }
  return tipo;
}

export async function emitirSenha(dados, chave) {
  const { tipo } = validarCampos(dados, { tipo: validarTipo });
  if (chave !== undefined && !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(chave)) {
    throw new ErroHttp(400, 'Idempotency-Key deve ser um UUID.');
  }
  const chaveNormalizada = chave?.toLowerCase();

  return emTransacao(async (conexao) => {
    if (chaveNormalizada) {
      const existente = await fila.reservarEmissao(conexao, chaveNormalizada);
      if (existente) {
        if (existente.tipo !== tipo) throw new ErroHttp(409, 'A chave já foi usada para outro tipo de senha.');
        return { ...existente, estado: 'AGUARDANDO' };
      }
    }

    const { dataOperacional } = exigirExpedienteAberto();
    await expedientes.garantirExpediente(conexao, dataOperacional);
    const expediente = await expedientes.bloquearExpediente(conexao, dataOperacional);
    if (!env.ignorarExpediente && expediente.fechamento_processado_em) {
      throw new ErroHttp(409, 'Expediente já encerrado.');
    }

    const ultimaSequencia = await fila.bloquearSequencia(conexao, dataOperacional, tipo);
    const { instante: emitidaEm } = exigirExpedienteAberto(dataOperacional);
    if (ultimaSequencia === 999) {
      throw new ErroHttp(409, 'A numeração deste tipo atingiu o limite diário.');
    }

    const sequencia = ultimaSequencia + 1;
    const dataCodigo = dataOperacional.slice(2).replaceAll('-', '');
    const codigo = `${dataCodigo}-${tipo}${String(sequencia).padStart(3, '0')}`;
    await fila.atualizarSequencia(conexao, dataOperacional, tipo, sequencia);
    const id = await fila.inserirSenha(conexao, { dataOperacional, tipo, sequencia, codigo, emitidaEm });
    await fila.colocarSenhaEmEspera(conexao, id);
    if (chaveNormalizada) await fila.vincularEmissao(conexao, chaveNormalizada, id);
    await registrarEvento(conexao, 'SENHA_EMITIDA', { senhaId: id });

    return { id, codigo, tipo, dataOperacional, emitidaEm, estado: 'AGUARDANDO' };
  });
}

async function selecionarProximaSenha(conexao, dataOperacional, proximoGrupo) {
  for (const tipo of ordemTiposDaVez(proximoGrupo)) {
    const senha = await fila.buscarPrimeiraPorTipo(conexao, dataOperacional, tipo);
    if (senha) return senha;
  }
  return null;
}

export async function chamarProximaSenha({ atendente, guicheId }) {
  if (!guicheId) throw new ErroHttp(409, 'Selecione um guichê ativo antes de chamar.');

  return emTransacao(async (conexao) => {
    const { dataOperacional } = exigirExpedienteAberto();
    const expediente = await expedientes.bloquearExpediente(conexao, dataOperacional);
    exigirExpedienteAberto(dataOperacional);
    if (!expediente) return null;
    if (!env.ignorarExpediente && expediente.fechamento_processado_em) {
      throw new ErroHttp(409, 'Expediente já encerrado.');
    }

    const guiche = await buscarGuiche(guicheId, conexao);
    if (!guiche?.ativo) throw new ErroHttp(409, 'O guichê está indisponível.');
    const responsavel = await buscarAtendente(atendente.id, conexao);
    if (!responsavel?.ativo) throw new ErroHttp(401, 'Acesso do atendente indisponível.');
    if (await existeAtendimentoOcupando(conexao, { atendenteId: atendente.id, guicheId })) {
      throw new ErroHttp(409, 'O atendente ou o guichê já tem um atendimento ativo.');
    }

    const senha = await selecionarProximaSenha(conexao, dataOperacional, expediente.proximo_grupo);
    const { instante: chamadaEm } = exigirExpedienteAberto(dataOperacional);
    if (!senha) return null;

    const senhaId = String(senha.id);
    const proximoGrupo = proximoGrupoDaChamada(senha.tipo);
    await fila.registrarPrimeiraChamada(conexao, { senhaId, atendenteId: atendente.id, guicheId, chamadaEm });
    await expedientes.atualizarProximoGrupo(conexao, dataOperacional, proximoGrupo);
    await registrarEvento(conexao, 'SENHA_CHAMADA', { atorId: atendente.id, guicheId, senhaId });

    return { ...senha, id: senhaId, estado: 'CHAMADA', chamadaEm, guiche: { id: guicheId, codigo: guiche.codigo } };
  }, { serializarChamadas: true });
}

export async function fecharExpedientesPendentes() {
  if (env.ignorarExpediente) return;
  const pendentes = await expedientes.listarFechamentosPendentes(obterHorarioOperacional());

  for (const { dataOperacional } of pendentes) {
    await emTransacao(async (conexao) => {
      const expediente = await expedientes.bloquearExpediente(conexao, dataOperacional);
      if (!expediente || expediente.fechamento_processado_em) return;

      const { instante, dataOperacional: hoje, encerradoHoje } = obterHorarioOperacional();
      if (dataOperacional > hoje || (dataOperacional === hoje && !encerradoHoje)) return;

      await fila.descartarSenhasEmEspera(conexao, dataOperacional, instante);
      await expedientes.registrarFechamento(conexao, dataOperacional, instante);
    });
  }
}
