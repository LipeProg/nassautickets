import { useCallback, useEffect, useRef, useState } from 'react';
import { ErroApi } from '../servicos/api.js';
import { useSessao } from './useSessao.js';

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
  const { requisitarPrivado, selecionarGuiche } = useSessao();
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [sincronizado, setSincronizado] = useState(false);
  const [aviso, setAviso] = useState(null);
  const requisicao = useRef(null);

  const executar = useCallback(async (tarefa, receber) => {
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
        setAviso({ erro: true, texto: mensagemDeErro(erro) });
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

  const atualizar = useCallback(() => executar(
    (signal) => Promise.all([
      requisitarPrivado('/guiches/disponiveis', { signal }),
      requisitarPrivado('/atendimentos/atual', { signal }),
    ]),
    ([guiches, atendimento]) => {
      setDados({ guiches, atendimento });
      setSincronizado(true);
    },
  ), [executar, requisitarPrivado]);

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
    const senhaId = encodeURIComponent(dados.atendimento.senhaId);
    return executar(async (signal) => {
      const registro = await requisitarPrivado(`/atendimentos/${senhaId}/${acao}`, { metodo: 'POST', signal });
      const terminou = registro.estado === 'ATENDIDA' || registro.estado === 'NÃO_COMPARECEU';
      const atendimento = terminou ? await requisitarPrivado('/atendimentos/atual', { signal }) : registro;
      return { registro, terminou, atendimento };
    }, ({ registro, terminou, atendimento }) => {
      setDados((anterior) => ({ ...anterior, atendimento }));
      if (terminou) setAviso({ texto: registro.estado === 'ATENDIDA'
        ? `Atendimento da senha ${registro.codigo} finalizado.`
        : `Não comparecimento registrado para a senha ${registro.codigo}.` });
    });
  }

  return { dados, carregando, sincronizado, aviso, atualizar, vincular, chamarProxima, transicionar };
}
