import { emTransacao } from '../config/database.js';
import * as atendimentos from '../repositories/atendimentos.repository.js';
import { buscarAtendente } from '../repositories/atendentes.repository.js';
import { registrarEvento } from '../repositories/auditoria.repository.js';
import { buscarGuiche } from '../repositories/guiches.repository.js';
import { ErroHttp } from '../utils/erro-http.js';
import { exigirExpedienteAberto } from '../utils/expediente.js';

const transicoes = {
  rechamar: {
    permitida: (atual) => atual.estado === 'CHAMADA' && !atual.segundaChamadaEm && !atual.inicioEm,
    estado: 'CHAMADA_NOVAMENTE',
    horario: 'segundaChamadaEm',
    evento: 'SENHA_RECHAMADA',
    emExpediente: true,
  },
  iniciar: {
    permitida: (atual) => !atual.inicioEm && (
      atual.estado === 'CHAMADA' ||
      (atual.estado === 'CHAMADA_NOVAMENTE' && Boolean(atual.segundaChamadaEm))
    ),
    estado: 'EM_ATENDIMENTO',
    horario: 'inicioEm',
    evento: 'ATENDIMENTO_INICIADO',
    emExpediente: true,
  },
  finalizar: {
    permitida: (atual) => atual.estado === 'EM_ATENDIMENTO' && Boolean(atual.inicioEm),
    estado: 'ATENDIDA',
    horario: 'fimEm',
    evento: 'ATENDIMENTO_FINALIZADO',
  },
  registrarAusencia: {
    permitida: (atual) => atual.estado === 'CHAMADA_NOVAMENTE' && Boolean(atual.segundaChamadaEm) && !atual.inicioEm,
    estado: 'NÃO_COMPARECEU',
    evento: 'SENHA_NAO_COMPARECEU',
  },
};

export function consultarAtual(atendenteId) {
  return atendimentos.buscarAtendimentoAtual(atendenteId);
}

export async function consultarPorSenha(senhaId, atendenteId) {
  return emTransacao(async (conexao) => {
    // Aguarda uma transição em curso do atendente antes de consultar o estado confirmado.
    const responsavel = await buscarAtendente(atendenteId, conexao);
    if (!responsavel?.ativo) throw new ErroHttp(401, 'Acesso do atendente indisponível.');

    const atendimento = await atendimentos.buscarAtendimento(senhaId, atendenteId, conexao, { bloquear: false });
    if (!atendimento) throw new ErroHttp(404, 'Atendimento não encontrado.');
    return atendimento;
  });
}

export async function transicionarAtendimento(senhaId, { atendente, guicheId }, acao) {
  const transicao = transicoes[acao];
  const vinculo = await atendimentos.buscarAtendimento(senhaId, atendente.id);
  if (!vinculo) throw new ErroHttp(404, 'Atendimento não encontrado.');

  return emTransacao(async (conexao) => {
    const guiche = await buscarGuiche(vinculo.guicheId, conexao);
    const responsavel = await buscarAtendente(atendente.id, conexao);
    if (!responsavel?.ativo) throw new ErroHttp(401, 'Acesso do atendente indisponível.');

    const atual = await atendimentos.buscarAtendimento(senhaId, atendente.id, conexao);
    if (!atual) throw new ErroHttp(404, 'Atendimento não encontrado.');
    if (atual.fimEm || !transicao.permitida(atual)) {
      throw new ErroHttp(409, 'Esta operação não é permitida no estado atual da senha.');
    }

    if (transicao.emExpediente && (!guiche?.ativo || guicheId !== String(atual.guicheId))) {
      throw new ErroHttp(409, 'Selecione o guichê ativo responsável pela chamada.');
    }

    if (acao === 'iniciar' && await atendimentos.existeAtendimentoOcupando(conexao, {
      atendenteId: atendente.id,
      guicheId: atual.guicheId,
      apenasIniciados: true,
    })) {
      throw new ErroHttp(409, 'O atendente ou o guichê já tem um atendimento em andamento.');
    }

    const instante = transicao.emExpediente ? exigirExpedienteAberto().instante : new Date();
    const horarios = transicao.horario ? { [transicao.horario]: instante } : {};
    await atendimentos.atualizarAtendimento(conexao, senhaId, transicao.estado, horarios);
    await registrarEvento(conexao, transicao.evento, { atorId: atendente.id, guicheId: atual.guicheId, senhaId });

    return { ...atual, ...horarios, estado: transicao.estado };
  }, { serializarChamadas: acao === 'rechamar' });
}
