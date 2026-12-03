import { useEffect, useState } from 'react';
import { requisitarApi } from '../servicos/api.js';

export function useChamadasPainel() {
  const [painel, setPainel] = useState({ chamadas: null, indisponivel: false });

  useEffect(() => {
    let montado = true;
    let requisicao;

    async function atualizar() {
      if (requisicao) return;

      const controle = new AbortController();
      requisicao = controle;
      const limite = window.setTimeout(() => controle.abort(), 8000);
      try {
        const dados = await requisitarApi('/painel/chamadas', { signal: controle.signal });
        if (!Array.isArray(dados?.chamadas)) throw new Error('Resposta inválida do painel.');
        const chamadas = dados.chamadas.slice(0, 5).map((chamada) => ({
          ...chamada,
          tentativa: Number(chamada.tentativa),
        }));
        if (montado) setPainel({ chamadas, indisponivel: false });
      } catch {
        if (montado) setPainel((anterior) => ({ ...anterior, indisponivel: true }));
      } finally {
        window.clearTimeout(limite);
        requisicao = undefined;
      }
    }

    void atualizar();
    const intervalo = window.setInterval(atualizar, 2000);

    return () => {
      montado = false;
      window.clearInterval(intervalo);
      requisicao?.abort();
    };
  }, []);

  return painel;
}
