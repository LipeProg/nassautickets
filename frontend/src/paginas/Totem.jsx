import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { ErroApi } from '../servicos/api.js';
import { emitirSenha, tiposSenha } from '../servicos/senhas.js';
import '../estilos/totem.css';

const chavePendente = 'nassauTickets.emissaoPendente';

function lerEmissaoPendente() {
  try {
    const tentativa = JSON.parse(window.sessionStorage.getItem(chavePendente));
    if (typeof tentativa?.chave === 'string' && Object.hasOwn(tiposSenha, tentativa.tipo)) return tentativa;
  } catch {
    return null;
  }
  return null;
}

export function Totem() {
  useTituloPagina('Totem de emissão de senhas');
  const [situacao, setSituacao] = useState({ fase: 'inicial' });
  const [pendente, setPendente] = useState(lerEmissaoPendente);
  const requisicao = useRef(null);

  useEffect(() => () => {
    requisicao.current?.abort();
    requisicao.current = null;
  }, []);

  function guardarTentativa(tentativa) {
    setPendente(tentativa);
    try {
      if (tentativa) window.sessionStorage.setItem(chavePendente, JSON.stringify(tentativa));
      else window.sessionStorage.removeItem(chavePendente);
    } catch {
      // Se o armazenamento estiver indisponível, a tentativa é mantida enquanto o Totem estiver aberto.
    }
  }

  async function solicitarSenha(tipo) {
    if (requisicao.current || (pendente && pendente.tipo !== tipo)) return;
    const controle = new AbortController();
    const tentativa = pendente ?? { tipo, chave: window.crypto.randomUUID() };
    requisicao.current = controle;
    guardarTentativa(tentativa);
    const limite = window.setTimeout(() => controle.abort(), 8000);
    setSituacao({ fase: 'emitindo' });

    try {
      const senha = await emitirSenha(tipo, tentativa.chave, controle.signal);
      if (!senha?.codigo) throw new Error('Resposta sem código de senha.');
      if (requisicao.current === controle) {
        guardarTentativa(null);
        setSituacao({ fase: 'sucesso', senha });
      }
    } catch (erro) {
      if (requisicao.current !== controle) return;
      const erroApi = erro instanceof ErroApi;
      const fechado = erroApi && erro.status === 409 && /expediente/i.test(erro.message);
      const rejeitada = erroApi && erro.status < 500 && erro.status !== 408 && erro.status !== 429;
      if (rejeitada) guardarTentativa(null);
      setSituacao({
        fase: 'erro',
        titulo: fechado ? 'Expediente encerrado' : rejeitada ? 'Falha na emissão' : 'Emissão pendente',
        mensagem: rejeitada
          ? erro.message
          : 'Não foi possível confirmar a emissão. Tente novamente pela mesma opção para recuperar a senha.',
      });
    } finally {
      window.clearTimeout(limite);
      if (requisicao.current === controle) requisicao.current = null;
    }
  }

  const emitindo = situacao.fase === 'emitindo';

  return (
    <section className="totem" aria-labelledby="titulo-totem">
      <header className="totem-cabecalho">
        <div className="totem-apresentacao">
          <h1 id="titulo-totem">Escolha o tipo<br className="totem-quebra" /> de atendimento</h1>
          <p>Já tem uma senha? <Link to="/painel">Acompanhe as chamadas <span aria-hidden="true">↗</span></Link></p>
        </div>
        <div className="totem-grafismo" aria-hidden="true"><span>+</span></div>
      </header>
      <div className="totem-opcoes" aria-busy={emitindo}>
        {Object.entries(tiposSenha).map(([tipo, nome]) => (
          <button
            className="totem-opcao"
            type="button"
            key={tipo}
            disabled={emitindo || Boolean(pendente && pendente.tipo !== tipo)}
            onClick={() => solicitarSenha(tipo)}
          >
            <span className="totem-tipo" aria-hidden="true">{tipo}</span>
            <span className="totem-nome">{pendente?.tipo === tipo && !emitindo ? `Tentar novamente · ${nome}` : nome}</span>
            <span className="totem-seta" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
      <div role="status" aria-atomic="true">
        {situacao.fase === 'inicial' && pendente && (
          <p className="totem-retorno">Há uma emissão pendente. Use a opção de tentativa para confirmar a senha.</p>
        )}
        {emitindo && <p className="totem-retorno">Emitindo senha…</p>}
        {situacao.fase === 'sucesso' && (
          <div className="totem-comprovante">
            <p>Senha emitida</p>
            <strong>{situacao.senha.codigo}</strong>
            <p>Aguarde a chamada no painel.</p>
          </div>
        )}
      </div>
      {situacao.fase === 'erro' && (
        <div className="totem-retorno" role="alert">
          <strong>{situacao.titulo}</strong>
          <p>{situacao.mensagem}</p>
        </div>
      )}
    </section>
  );
}
