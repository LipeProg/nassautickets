import { useState } from 'react';
import { useSessao } from '../hooks/useSessao.js';
import { useTerminal } from '../hooks/useTerminal.js';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { tiposSenha } from '../servicos/senhas.js';
import '../estilos/acesso.css';

const estados = {
  CHAMADA: '1ª chamada registrada',
  CHAMADA_NOVAMENTE: '2ª chamada registrada',
  EM_ATENDIMENTO: 'Em atendimento',
};

const relogio = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Recife',
  hour: '2-digit',
  minute: '2-digit',
});

function Horario({ valor }) {
  return valor ? <time dateTime={valor}>{relogio.format(new Date(valor))}</time> : '—';
}

export function Atendimento() {
  useTituloPagina('Terminal do atendente');
  const { sessao } = useSessao();
  const { dados, carregando, sincronizado, aviso, pendencia, atualizar, vincular, chamarProxima, transicionar } = useTerminal();
  const [escolha, setEscolha] = useState(null);
  const guiches = dados?.guiches ?? [];
  const atendimento = dados?.atendimento;
  const guiche = guiches.find(({ id }) => id === sessao.guicheId);
  const escolhido = guiches.find(({ id }) => id === (escolha ?? sessao.guicheId));
  const podeOperar = sincronizado && !carregando && !pendencia;
  const noGuicheResponsavel = Boolean(guiche && guiche.id === String(atendimento?.guicheId));
  const primeiraChamada = atendimento?.estado === 'CHAMADA';
  const segundaChamada = atendimento?.estado === 'CHAMADA_NOVAMENTE' && Boolean(atendimento.segundaChamadaEm);
  const emAtendimento = atendimento?.estado === 'EM_ATENDIMENTO';

  return (
    <section className="terminal" aria-labelledby="titulo-terminal">
      <header className="terminal-cabecalho">
        <div>
          <h1 id="titulo-terminal">Terminal de atendimento</h1>
          <p>{sessao.atendente.nome} · {sessao.atendente.gestor ? 'Gestor' : 'Atendente'}</p>
        </div>
        <button type="button" className="operacao-botao operacao-secundario"
          disabled={carregando} onClick={atualizar}>{pendencia ? 'Consultar situação da senha' : 'Atualizar dados'}</button>
      </header>

      <div className="terminal-retorno" aria-live="polite" aria-atomic="true">
        {carregando && <p className="operacao-aviso">{dados ? 'Processando…' : 'Carregando o terminal…'}</p>}
        {aviso && <p className={aviso.erro ? 'operacao-aviso operacao-erro' : 'operacao-aviso'}>{aviso.texto}</p>}
        {!carregando && !aviso && pendencia && (
          <p className="operacao-aviso">Consulte a situação da senha {pendencia.codigo} para confirmar a operação anterior.</p>
        )}
      </div>

      <div className="terminal-colunas">
        <section className="terminal-cartao" aria-labelledby="titulo-guiche">
          <h2 id="titulo-guiche">Guichê de atendimento</h2>
          <p className="terminal-complemento">{guiche ? `Guichê ativo na sessão: ${guiche.codigo}` : 'Nenhum guichê vinculado à sessão.'}</p>
          <form className="operacao-formulario" onSubmit={(evento) => {
            evento.preventDefault();
            if (escolhido) void vincular(escolhido.id);
          }}>
            <label>
              Guichês disponíveis
              <select value={escolhido?.id ?? ''} onChange={(evento) => setEscolha(evento.target.value)}
                disabled={!podeOperar || !guiches.length}>
                <option value="">Selecione um guichê</option>
                {guiches.map(({ id, codigo }) => <option key={id} value={id}>Guichê {codigo}</option>)}
              </select>
            </label>
            <button type="submit" className="operacao-botao operacao-secundario"
              disabled={!podeOperar || !escolhido || escolhido.id === guiche?.id}>Selecionar guichê</button>
          </form>
          {sincronizado && !guiches.length && <p className="terminal-complemento">Nenhum guichê disponível.</p>}
          <button type="button" className="operacao-botao terminal-proxima"
            disabled={!podeOperar || !guiche || Boolean(atendimento)} onClick={chamarProxima}>Chamar próxima senha</button>
        </section>

        <section className="terminal-cartao" aria-labelledby="titulo-atual">
          <h2 id="titulo-atual">Atendimento atual</h2>
          {atendimento ? (
            <>
              <p className="terminal-estado">{estados[atendimento.estado] ?? atendimento.estado}</p>
              <p className="terminal-senha">{atendimento.codigo}</p>
              <p className="terminal-complemento">{tiposSenha[atendimento.tipo]} · Guichê {atendimento.guicheCodigo}</p>
              <dl className="terminal-horarios">
                <div><dt>Primeira chamada</dt><dd><Horario valor={atendimento.primeiraChamadaEm} /></dd></div>
                <div><dt>Segunda chamada</dt><dd><Horario valor={atendimento.segundaChamadaEm} /></dd></div>
                <div><dt>Início do atendimento</dt><dd><Horario valor={atendimento.inicioEm} /></dd></div>
              </dl>
              {(primeiraChamada || segundaChamada) && !noGuicheResponsavel && (
                <p className="terminal-complemento">Selecione o guichê da chamada para iniciar ou rechamar.</p>
              )}
              <div className="terminal-acoes">
                <button type="button" className="operacao-botao"
                  disabled={!podeOperar || !noGuicheResponsavel || !(primeiraChamada || segundaChamada)}
                  onClick={() => transicionar('iniciar')}>Iniciar atendimento</button>
                <button type="button" className="operacao-botao operacao-secundario"
                  disabled={!podeOperar || !segundaChamada} onClick={() => transicionar('nao-comparecimento')}>
                  Registrar não comparecimento
                </button>
                <button type="button" className="operacao-botao operacao-secundario"
                  disabled={!podeOperar || !noGuicheResponsavel || !primeiraChamada}
                  onClick={() => transicionar('rechamar')}>Chamar novamente</button>
                <button type="button" className="operacao-botao"
                  disabled={!podeOperar || !emAtendimento} onClick={() => transicionar('finalizar')}>Finalizar atendimento</button>
              </div>
            </>
          ) : sincronizado && <p className="terminal-complemento">Nenhum atendimento em aberto.</p>}
        </section>
      </div>
    </section>
  );
}
