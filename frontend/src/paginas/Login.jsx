import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useSessao } from '../hooks/useSessao.js';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { ErroApi, requisitarApi } from '../servicos/api.js';
import '../estilos/acesso.css';

export function Login() {
  useTituloPagina('Login');
  const { sessao, avisoSessao, iniciarSessao } = useSessao();
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const requisicao = useRef(null);

  useEffect(() => () => {
    requisicao.current?.abort();
    requisicao.current = null;
  }, []);

  async function entrar(evento) {
    evento.preventDefault();
    if (requisicao.current) return;

    const form = new FormData(evento.currentTarget);
    const controle = new AbortController();
    requisicao.current = controle;
    const limite = window.setTimeout(() => controle.abort(), 8000);
    setEnviando(true);
    setErro('');
    try {
      const dados = await requisitarApi('/auth/login', {
        metodo: 'POST',
        corpo: { login: form.get('login'), senha: form.get('senha') },
        signal: controle.signal,
      });
      if (requisicao.current === controle) iniciarSessao(dados);
    } catch (falha) {
      if (requisicao.current === controle) {
        setErro(falha instanceof ErroApi && falha.status < 500 ? falha.message : 'API indisponível. Tente novamente.');
      }
    } finally {
      window.clearTimeout(limite);
      if (requisicao.current === controle) {
        requisicao.current = null;
        setEnviando(false);
      }
    }
  }

  if (sessao && sessao.expiraEm > Date.now()) return <Navigate to="/atendimento" replace />;

  return (
    <section className="login-area" aria-labelledby="titulo-login">
      <div className="login-laboratorio">
        <span aria-hidden="true">+</span>
        <p>Laboratório de<br />análises clínicas</p>
      </div>
      <div className="login-conteudo">
        <h1 id="titulo-login">Entrar</h1>
        <p>Acesso do atendente e do gestor</p>
        {avisoSessao && !erro && <p className="operacao-aviso" role="status">{avisoSessao}</p>}
        {erro && <p className="operacao-aviso" role="alert">{erro}</p>}
        <form className="operacao-formulario" onSubmit={entrar} aria-busy={enviando}>
          <label>
            Login
            <input name="login" autoComplete="username" maxLength={120} placeholder="Digite seu login" required />
          </label>
          <label>
            Senha
            <input name="senha" type="password" autoComplete="current-password" placeholder="Digite sua senha" required />
          </label>
          <button type="submit" className="operacao-botao" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </section>
  );
}
