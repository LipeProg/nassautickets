import { useCallback, useEffect, useRef, useState } from 'react';
import { ContextoSessao } from '../hooks/useSessao.js';
import { ErroApi, requisitarApi } from '../servicos/api.js';

const chaveSessao = 'nassauTickets.sessao';
const avisoSessaoExpirada = 'Sua sessão expirou. Entre novamente.';

function lerSessao(dados) {
  if (typeof dados?.token !== 'string' || typeof dados.atendente?.nome !== 'string') return null;

  try {
    const partes = dados.token.split('.');
    if (partes.length !== 3) return null;
    const { exp, sub, guicheId } = JSON.parse(atob(partes[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!Number.isSafeInteger(exp) || sub !== String(dados.atendente.id)) return null;
    return {
      token: dados.token,
      atendente: dados.atendente,
      expiraEm: exp * 1000,
      guicheId: guicheId == null ? null : String(guicheId),
    };
  } catch {
    return null;
  }
}

function restaurarSessao() {
  try {
    const sessao = lerSessao(JSON.parse(window.sessionStorage.getItem(chaveSessao)));
    if (sessao?.expiraEm > Date.now()) return sessao;
    window.sessionStorage.removeItem(chaveSessao);
  } catch {
    return null;
  }
  return null;
}

export function SessaoProvider({ children }) {
  const [sessao, setSessao] = useState(restaurarSessao);
  const [avisoSessao, setAvisoSessao] = useState('');
  const atual = useRef(sessao);

  const salvar = useCallback((nova, aviso = '') => {
    atual.current = nova;
    setSessao(nova);
    setAvisoSessao(aviso);
    try {
      if (nova) window.sessionStorage.setItem(chaveSessao, JSON.stringify(nova));
      else window.sessionStorage.removeItem(chaveSessao);
    } catch {
      // A sessão permanece disponível em memória quando o navegador bloqueia o armazenamento.
    }
  }, []);

  const encerrarSessao = useCallback(() => salvar(null), [salvar]);

  useEffect(() => {
    if (!sessao) return;
    function encerrarSeExpirada() {
      if (atual.current === sessao && Date.now() >= sessao.expiraEm) salvar(null, avisoSessaoExpirada);
    }

    const timer = window.setTimeout(encerrarSeExpirada, Math.max(0, sessao.expiraEm - Date.now()));
    document.addEventListener('visibilitychange', encerrarSeExpirada);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', encerrarSeExpirada);
    };
  }, [sessao, salvar]);

  function iniciarSessao(dados) {
    const nova = lerSessao(dados);
    if (!nova || nova.expiraEm <= Date.now()) throw new ErroApi(401, 'Sessão inválida ou expirada.');
    salvar(nova);
  }

  const requisitarPrivado = useCallback(async (caminho, opcoes) => {
    const usada = atual.current;
    if (!usada || usada.expiraEm <= Date.now()) {
      if (usada) salvar(null, avisoSessaoExpirada);
      throw new ErroApi(401, avisoSessaoExpirada);
    }

    try {
      return await requisitarApi(caminho, { ...opcoes, token: usada.token });
    } catch (erro) {
      if (erro instanceof ErroApi && erro.status === 401 && atual.current === usada) {
        salvar(null, 'Sessão indisponível. Entre novamente.');
      }
      throw erro;
    }
  }, [salvar]);

  async function selecionarGuiche(guicheId, signal) {
    const anterior = atual.current;
    const dados = await requisitarPrivado('/auth/guiche', { metodo: 'PUT', corpo: { guicheId }, signal });
    if (atual.current !== anterior || signal?.aborted) return null;

    const nova = lerSessao({ token: dados?.token, atendente: anterior.atendente });
    if (!nova || nova.expiraEm <= Date.now() || nova.guicheId !== guicheId) {
      throw new ErroApi(502, 'Não foi possível confirmar a seleção do guichê.');
    }
    salvar(nova);
    return dados.guiche;
  }

  return (
    <ContextoSessao.Provider value={{
      sessao, avisoSessao, iniciarSessao, encerrarSessao, requisitarPrivado, selecionarGuiche,
    }}>
      {children}
    </ContextoSessao.Provider>
  );
}
