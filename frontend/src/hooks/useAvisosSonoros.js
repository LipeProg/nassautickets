import { useCallback, useEffect, useRef, useState } from 'react';
import { obterSequencia, tiposSenha } from '../servicos/senhas.js';

function falar(texto, aoFalhar) {
  const sintese = window.speechSynthesis;
  const aviso = new window.SpeechSynthesisUtterance(texto);
  aviso.lang = 'pt-BR';
  const voz = sintese.getVoices().find((opcao) => opcao.lang.toLowerCase() === 'pt-br');
  if (voz) aviso.voice = voz;
  aviso.onerror = ({ error }) => {
    if (error !== 'canceled' && error !== 'interrupted') aoFalhar();
  };
  sintese.speak(aviso);
}

function textoDaChamada({ codigo, tipo, guiche, tentativa }) {
  const ultima = tentativa === 2 ? 'Última chamada. ' : '';
  const sequencia = [...obterSequencia(codigo)].join(' ');
  const destino = /^\d+$/.test(guiche) ? [...guiche].join(' ') : guiche;
  return `${ultima}${tiposSenha[tipo]}, sequência ${sequencia}. Guichê ${destino}.`;
}

export function useAvisosSonoros(chamadas) {
  const suportado = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const [audio, setAudio] = useState('desativado');
  const eventosVistos = useRef(null);
  const sessaoAudio = useRef(0);

  const falhaDeAudio = useCallback((sessao) => {
    if (sessao !== sessaoAudio.current) return;
    sessaoAudio.current++;
    window.speechSynthesis.cancel();
    setAudio('erro');
  }, []);

  function alternarAudio() {
    if (!suportado) return;
    const sessao = ++sessaoAudio.current;
    if (audio === 'ativo') {
      window.speechSynthesis.cancel();
      setAudio('desativado');
      return;
    }

    setAudio('ativo');
    try {
      // O primeiro aviso é solicitado diretamente no clique do usuário.
      falar('Áudio do painel ativado.', () => falhaDeAudio(sessao));
    } catch {
      falhaDeAudio(sessao);
    }
  }

  useEffect(() => {
    if (!chamadas) return;
    if (!eventosVistos.current) {
      eventosVistos.current = new Set(chamadas.map(({ eventoId }) => eventoId));
      return;
    }

    const sessao = sessaoAudio.current;
    for (const chamada of [...chamadas].reverse()) {
      if (eventosVistos.current.has(chamada.eventoId)) continue;
      eventosVistos.current.add(chamada.eventoId);
      if (audio === 'ativo' && sessao === sessaoAudio.current) {
        try {
          falar(textoDaChamada(chamada), () => falhaDeAudio(sessao));
        } catch {
          falhaDeAudio(sessao);
        }
      }
    }
  }, [chamadas, audio, falhaDeAudio]);

  useEffect(() => () => {
    sessaoAudio.current++;
    if (suportado) window.speechSynthesis.cancel();
  }, [suportado]);

  return { audio, suportado, alternarAudio };
}
