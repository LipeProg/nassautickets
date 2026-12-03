import { useCallback, useEffect, useRef, useState } from 'react';
import { useOperacaoGestao } from '../hooks/useOperacaoGestao.js';
import { useSessao } from '../hooks/useSessao.js';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { AvisoGestao } from './AvisoGestao.jsx';
import { TabelaGestao } from './TabelaGestao.jsx';
import '../estilos/acesso.css';
import '../estilos/gestao.css';

export function GestaoCadastros({
  titulo, recurso, entidade, tituloNovo, colunas, campos, identificar, permiteDesativar = () => true,
}) {
  useTituloPagina(titulo);
  const { requisitarPrivado } = useSessao();
  const { carregando, aviso, executar } = useOperacaoGestao();
  const [registros, setRegistros] = useState(null);
  const [formulario, setFormulario] = useState(null);
  const tituloFormulario = useRef(null);
  const registroAtual = formulario?.registro;

  const carregar = useCallback(() => executar(
    (signal) => requisitarPrivado(recurso, { signal }),
    setRegistros,
  ), [executar, requisitarPrivado, recurso]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (formulario) tituloFormulario.current?.focus();
  }, [formulario]);

  function salvar(evento) {
    evento.preventDefault();
    const valores = new FormData(evento.currentTarget);
    const corpo = {};
    for (const campo of campos) {
      const valor = valores.get(campo.nome);
      if (campo.senha && registroAtual && valor === '') continue;
      corpo[campo.nome] = campo.senha ? valor : valor.trim();
    }

    void executar(
      (signal) => requisitarPrivado(registroAtual ? `${recurso}/${registroAtual.id}` : recurso, {
        metodo: registroAtual ? 'PATCH' : 'POST', corpo, signal,
      }),
      (salvo) => {
        setRegistros((lista) => registroAtual
          ? lista.map((item) => item.id === salvo.id ? salvo : item)
          : [...lista, salvo]);
        setFormulario(null);
      },
      registroAtual ? 'Alterações salvas.' : 'Cadastro concluído.',
    );
  }

  function desativar(registro) {
    if (!window.confirm(`Desativar ${identificar(registro)}?`)) return;
    void executar(
      (signal) => requisitarPrivado(`${recurso}/${registro.id}`, { metodo: 'DELETE', signal }),
      () => setRegistros((lista) => lista.map((item) => item.id === registro.id ? { ...item, ativo: false } : item)),
      'Desativação concluída.',
    );
  }

  return (
    <section className="gestao" aria-labelledby="titulo-gestao">
      <header className="gestao-cabecalho">
        <h1 id="titulo-gestao">{titulo}</h1>
        <button type="button" className="operacao-botao" disabled={carregando || !registros}
          onClick={() => setFormulario({ registro: null })}>{tituloNovo}</button>
      </header>
      <AvisoGestao carregando={carregando} aviso={aviso}
        mensagemCarregando={registros ? 'Processando…' : 'Carregando cadastros…'} />

      <div className={formulario ? 'gestao-colunas' : ''}>
        <section className="gestao-cartao" aria-labelledby="titulo-cadastros">
          <div className="gestao-cabecalho">
            <h2 id="titulo-cadastros">Cadastros</h2>
            <button type="button" className="operacao-botao operacao-secundario"
              disabled={carregando} onClick={carregar}>Atualizar lista</button>
          </div>
          {registros?.length ? (
            <TabelaGestao titulo="Cadastros" colunas={[...colunas.map(({ titulo: coluna }) => coluna), 'Situação', 'Ações']}>
              {registros.map((registro) => (
                <tr key={registro.id}>
                  {colunas.map(({ titulo: coluna, valor }) => <td key={coluna}>{valor(registro)}</td>)}
                  <td><span className={registro.ativo ? 'gestao-ativo' : 'gestao-inativo'}>
                    {registro.ativo ? 'Ativo' : 'Inativo'}
                  </span></td>
                  <td>
                    <div className="gestao-acoes">
                      <button type="button" disabled={carregando} aria-label={`Editar ${identificar(registro)}`}
                        onClick={() => setFormulario({ registro })}>Editar</button>
                      {registro.ativo && permiteDesativar(registro) && (
                        <button type="button" disabled={carregando} aria-label={`Desativar ${identificar(registro)}`}
                          onClick={() => desativar(registro)}>Desativar</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </TabelaGestao>
          ) : registros && <p className="gestao-vazio">Nenhum cadastro encontrado.</p>}
        </section>

        {formulario && (
          <section className="gestao-cartao" aria-labelledby="titulo-edicao">
            <h2 id="titulo-edicao" tabIndex={-1} ref={tituloFormulario}>
              {registroAtual ? `Editar ${entidade}` : tituloNovo}
            </h2>
            <form className="operacao-formulario" key={registroAtual?.id ?? 'novo'} onSubmit={salvar}>
              {campos.map(({ nome, rotulo, senha, maxLength }) => (
                <label key={nome}>
                  {senha && registroAtual ? 'Nova senha' : rotulo}
                  <input name={nome} type={senha ? 'password' : 'text'}
                    defaultValue={senha ? '' : registroAtual?.[nome] ?? ''}
                    autoComplete={senha ? 'new-password' : 'off'}
                    placeholder={senha && registroAtual ? 'Em branco para manter a senha' : undefined}
                    maxLength={maxLength} minLength={senha ? 8 : undefined}
                    required={!senha || !registroAtual} disabled={carregando} />
                </label>
              ))}
              <button type="submit" className="operacao-botao" disabled={carregando}>
                {registroAtual ? 'Salvar alterações' : 'Cadastrar'}
              </button>
              <button type="button" className="operacao-botao operacao-secundario"
                disabled={carregando} onClick={() => setFormulario(null)}>Cancelar</button>
            </form>
          </section>
        )}
      </div>
    </section>
  );
}
