import { useCallback, useEffect, useRef, useState } from 'react';
import { ErroApi } from '../servicos/api.js';
import { useSessao } from './useSessao.js';

const encerramentos = {
  finalizar: 'ATENDIDA',
  'nao-comparecimento': 'NÃO_COMPARECEU',
};

function lerPendencia(chave) {
  try {
    const pendencia = JSON.parse(window.sessionStorage.getItem(chave));
    if (typeof pendencia?.senhaId === 'string' && typeof pendencia.codigo === 'string'
      && Object.hasOwn(encerramentos, pendencia.acao)) return pendencia;
  } catch {
    return null;
  }
  return null;
}

function resultadoDoEncerramento(registro, acao) {
  if (registro.estado === 'ATENDIDA') return { texto: `Atendimento da senha ${registro.codigo} finalizado.` };
  if (registro.estado === 'NÃO_COMPARECEU') {
    return { texto: `Não comparecimento registrado para a senha ${registro.codigo}.` };
  }
  const descricao = acao === 'finalizar' ? 'A finalização' : 'O não comparecimento';
  return { texto: `${descricao} da senha ${registro.codigo} ainda não consta. Tente novamente se a ação estiver disponível.` };
}

function mensagemDeErro(erro) {
  if (!(erro instanceof ErroApi) || erro.status >= 500) {
    return 'API indisponível. Atualize os dados antes de tentar novamente.';
  }
  if (erro.status === 409 && /expediente/i.test(erro.message)) {
    return /encerrado/i.test(erro.message) ? erro.message : 'Expediente encerrado. ' + erro.message;
  }
  return erro.message;
}

export function useTerminal() {
  const { sessao, requisitarPrivado, selecionarGuiche } = useSessao();
  const chavePendencia = `nassauTickets.encerramentoPendente.${sessao.atendente.id}`;
  const [pendencia, setPendencia] = useState(() => lerPendencia(chavePendencia));
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [sincronizado, setSincronizado] = useState(false);
  const [aviso, setAviso] = useState(null);
  const requisicao = useRef(null);

  const guardarPendencia = useCallback((registro) => {
    setPendencia(registro);
    try {
      if (registro) window.sessionStorage.setItem(chavePendencia, JSON.stringify(registro));
      else window.sessionStorage.removeItem(chavePendencia);
    } catch {
      // A pendência permanece em memória enquanto o terminal estiver aberto.
    }
  }, [chavePendencia]);

  const executar = useCallback(async (tarefa, receber, tratarErro) => {
    if (requisicao.current) return;
    const controle = new AbortController();
    requisicao.current = controle;
    const limite = window.setTimeout(() => controle.abort(), 8000);
    setCarregando(true);
    setAviso(null);

    try {
      const resultado = await tarefa(controle.signal);
      if (requisicao.current === controle) receber(resultado);
    } catch (erro) {
      if (requisicao.current === controle) {
        setAviso(tratarErro?.(erro) ?? { erro: true, texto: mensagemDeErro(erro) });
        if (!(erro instanceof ErroApi) || erro.status >= 500 || erro.status === 404) {
          setSincronizado(false);
        }
      }
    } finally {
      window.clearTimeout(limite);
      controle.abort();
      if (requisicao.current === controle) {
        requisicao.current = null;
        setCarregando(false);
      }
    }
  }, []);

  const consultarDados = useCallback(async (signal) => {
    const [guiches, atendimento] = await Promise.all([
      requisitarPrivado('/guiches/disponiveis', { signal }),
      requisitarPrivado('/atendimentos/atual', { signal }),
    ]);
    return { guiches, atendimento };
  }, [requisitarPrivado]);

  const atualizar = useCallback(() => executar(
    consultarDados,
    (novosDados) => {
      setDados(novosDados);
      setSincronizado(true);
    },
  ), [consultarDados, executar]);

  function consultarPendencia(registroPendente) {
    return executar(async (signal) => {
      const registro = await requisitarPrivado(
        `/atendimentos/${encodeURIComponent(registroPendente.senhaId)}`, { signal },
      );
      if (String(registro?.senhaId) !== registroPendente.senhaId || !registro.estado) {
        throw new Error('Resposta inválida na consulta do atendimento.');
      }
      const novosDados = await consultarDados(signal).catch(() => null);
      return { registro, novosDados };
    }, ({ registro, novosDados }) => {
      guardarPendencia(null);
      const resultado = resultadoDoEncerramento(registro, registroPendente.acao);
      setAviso(novosDados ? resultado : {
        erro: true,
        texto: `${resultado.texto} Atualize os dados para voltar a operar.`,
      });
      if (novosDados) setDados(novosDados);
      else setDados(null);
      setSincronizado(Boolean(novosDados));
    }, () => ({
      erro: true,
      texto: `Não foi possível consultar a situação da senha ${registroPendente.codigo}. Consulte novamente antes de repetir a operação.`,
    }));
  }

  useEffect(() => {
    void atualizar();
    return () => {
      requisicao.current?.abort();
      requisicao.current = null;
    };
  }, [atualizar]);

  function vincular(guicheId) {
    return executar((signal) => selecionarGuiche(guicheId, signal), (guiche) => {
      if (guiche) setAviso({ texto: `Guichê ${guiche.codigo} selecionado.` });
    });
  }

  function chamarProxima() {
    return executar(
      (signal) => requisitarPrivado('/fila/chamar', { metodo: 'POST', signal }),
      (chamada) => {
        if (!chamada) {
          setAviso({ texto: 'Fila vazia. Nenhuma senha aguardando.' });
          return;
        }
        const { id, guiche, chamadaEm, ...senha } = chamada;
        setDados((anterior) => ({
          ...anterior,
          atendimento: { ...senha, senhaId: id, guicheId: guiche.id, guicheCodigo: guiche.codigo, primeiraChamadaEm: chamadaEm },
        }));
      },
    );
  }

  function transicionar(acao) {
    if (pendencia) return;
    const { codigo, senhaId: id } = dados.atendimento;
    const senhaId = encodeURIComponent(id);
    const estadoFinal = encerramentos[acao];
    const tentativa = { acao, codigo, senhaId: String(id) };
    return executar(async (signal) => {
      if (estadoFinal) guardarPendencia(tentativa);
      const registro = await requisitarPrivado(`/atendimentos/${senhaId}/${acao}`, { metodo: 'POST', signal });
      if (estadoFinal && (String(registro?.senhaId) !== tentativa.senhaId || registro.estado !== estadoFinal)) {
        throw new Error('Resposta inválida ao encerrar o atendimento.');
      }
      return registro;
    }, (registro) => {
      setDados((anterior) => ({ ...anterior, atendimento: estadoFinal ? null : registro }));
      if (estadoFinal) {
        guardarPendencia(null);
        setAviso(resultadoDoEncerramento(registro, acao));
      }
    }, (erro) => {
      if (!estadoFinal) return;
      if (erro instanceof ErroApi && [400, 401, 403, 404, 422].includes(erro.status)) {
        guardarPendencia(null);
        return;
      }
      return {
        erro: true,
        texto: `A API não confirmou a operação para a senha ${codigo}. Consulte a situação antes de tentar novamente.`,
      };
    });
  }

  return {
    dados, carregando, sincronizado, aviso, pendencia, vincular, chamarProxima, transicionar,
    atualizar: pendencia ? () => consultarPendencia(pendencia) : atualizar,
  };
}
