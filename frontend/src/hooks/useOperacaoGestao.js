import { useCallback, useEffect, useRef, useState } from 'react';
import { ErroApi } from '../servicos/api.js';

export function useOperacaoGestao() {
  const [carregando, setCarregando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const requisicao = useRef(null);

  useEffect(() => () => {
    requisicao.current?.abort();
    requisicao.current = null;
  }, []);

  const executar = useCallback(async (operacao, receber, sucesso) => {
    if (requisicao.current) return;
    const controle = new AbortController();
    requisicao.current = controle;
    const limite = window.setTimeout(() => controle.abort(), 8000);
    setCarregando(true);
    setAviso(null);

    try {
      const resultado = await operacao(controle.signal);
      if (requisicao.current !== controle) return;
      receber(resultado);
      if (sucesso) setAviso({ texto: sucesso });
    } catch (erro) {
      if (requisicao.current !== controle) return;
      setAviso({
        erro: true,
        texto: erro instanceof ErroApi && erro.status < 500
          ? erro.message
          : 'API indisponível. Atualize os dados antes de tentar novamente.',
      });
    } finally {
      window.clearTimeout(limite);
      controle.abort();
      if (requisicao.current === controle) {
        requisicao.current = null;
        setCarregando(false);
      }
    }
  }, []);

  return { carregando, aviso, executar };
}
