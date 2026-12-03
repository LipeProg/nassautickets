import { useEffect, useState } from 'react';
import { requisitarApi } from '../servicos/api.js';

function normalizarChamada(chamada) {
  return { ...chamada, tentativa: Number(chamada.tentativa) };
}

export function useChamadasPainel() {
  const [painel, setPainel] = useState({ chamadas: null, eventos: [], indisponivel: false });

  useEffect(() => {
    let montado = true;
    let requisicao;
    let cursor;

    async function atualizar() {
      if (requisicao) return;

      const controle = new AbortController();
      requisicao = controle;
      const limite = window.setTimeout(() => controle.abort(), 8000);
      try {
        const caminho = cursor === undefined ? '/painel/chamadas' : `/painel/chamadas?depoisDe=${cursor}`;
        const dados = await requisitarApi(caminho, { signal: controle.signal });
        if (!Array.isArray(dados?.chamadas) || !Array.isArray(dados.eventos)
          || typeof dados.cursor !== 'string' || !/^\d+$/.test(dados.cursor)) {
          throw new Error('Resposta inválida do painel.');
        }
        if (!montado) return;
        setPainel({
          chamadas: dados.chamadas.slice(0, 5).map(normalizarChamada),
          eventos: dados.eventos.map(normalizarChamada),
          indisponivel: false,
        });
        cursor = dados.cursor;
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
