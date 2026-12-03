import { useEffect, useRef, useState } from 'react';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { ErroApi } from '../servicos/api.js';
import { emitirSenha, tiposSenha } from '../servicos/senhas.js';
import '../estilos/totem.css';

export function Totem() {
  useTituloPagina('Totem de emissão de senhas');
  const [situacao, setSituacao] = useState({ fase: 'inicial' });
  const requisicao = useRef(null);

  useEffect(() => () => {
    requisicao.current?.abort();
    requisicao.current = null;
  }, []);

  async function solicitarSenha(tipo) {
    if (requisicao.current) return;
    const controle = new AbortController();
    requisicao.current = controle;
    const limite = window.setTimeout(() => controle.abort(), 8000);
    setSituacao({ fase: 'emitindo' });

    try {
      const senha = await emitirSenha(tipo, controle.signal);
      if (!senha?.codigo) throw new Error('Resposta sem código de senha.');
      if (requisicao.current === controle) setSituacao({ fase: 'sucesso', senha });
    } catch (erro) {
      if (requisicao.current !== controle) return;
      const erroApi = erro instanceof ErroApi;
      const fechado = erroApi && erro.status === 409 && /expediente/i.test(erro.message);
      setSituacao({
        fase: 'erro',
        titulo: fechado ? 'Expediente encerrado' : 'Falha na emissão',
        mensagem: erroApi
          ? erro.message
          : 'Não foi possível confirmar a emissão. Verifique a conexão antes de tentar novamente.',
      });
    } finally {
      window.clearTimeout(limite);
      if (requisicao.current === controle) requisicao.current = null;
    }
  }

  const emitindo = situacao.fase === 'emitindo';

  return (
    <section className="totem" aria-labelledby="titulo-totem">
      <h1 id="titulo-totem">Escolha o tipo de atendimento</h1>
      <div className="totem-opcoes" aria-busy={emitindo}>
        {Object.entries(tiposSenha).map(([tipo, nome]) => (
          <button
            className="totem-opcao"
            type="button"
            key={tipo}
            disabled={emitindo}
            onClick={() => solicitarSenha(tipo)}
          >
            <span className="totem-tipo" aria-hidden="true">{tipo}</span>
            <span>{nome}</span>
            <span className="totem-seta" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
      <div role="status" aria-atomic="true">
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
