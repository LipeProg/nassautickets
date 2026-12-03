import { useState } from 'react';
import { AvisoGestao } from '../componentes/AvisoGestao.jsx';
import { TabelaGestao } from '../componentes/TabelaGestao.jsx';
import { useOperacaoGestao } from '../hooks/useOperacaoGestao.js';
import { useSessao } from '../hooks/useSessao.js';
import { useTituloPagina } from '../hooks/useTituloPagina.js';
import { tiposSenha } from '../servicos/senhas.js';
import '../estilos/acesso.css';
import '../estilos/gestao.css';

const fuso = 'America/Recife';
const formatoDia = new Intl.DateTimeFormat('pt-BR', {
  timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit',
});
const formatoHorario = new Intl.DateTimeFormat('pt-BR', {
  timeZone: fuso, dateStyle: 'short', timeStyle: 'short',
});
const formatoNumero = new Intl.NumberFormat('pt-BR');

function dataDeHoje() {
  const { year, month, day } = Object.fromEntries(formatoDia.formatToParts(new Date())
    .map(({ type, value }) => [type, value]));
  return `${year}-${month}-${day}`;
}

function duracao(valor) {
  if (!Number.isFinite(valor)) return '—';
  const total = Math.round(valor);
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  return minutos ? `${minutos} min ${segundos} s` : `${segundos} s`;
}

function Horario({ valor }) {
  return valor ? <time dateTime={valor}>{formatoHorario.format(new Date(valor))}</time> : '—';
}

function DetalhesRelatorio({ relatorio, registros, mensal }) {
  const { periodo, totais, porTipo, indicadores, senhas } = relatorio;
  const inicio = new Date(`${periodo.inicio}T12:00:00Z`);
  const periodoExibido = mensal
    ? new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, month: 'long', year: 'numeric' }).format(inicio)
    : formatoDia.format(inicio);

  return (
    <div className="relatorio-resultados">
      <h2>Resultados de {periodoExibido}</h2>
      <dl className="relatorio-indicadores">
        <div className="gestao-cartao">
          <dt>Senhas emitidas</dt><dd>{formatoNumero.format(totais.emitidas)}</dd>
        </div>
        <div className="gestao-cartao">
          <dt>Senhas atendidas</dt><dd>{formatoNumero.format(totais.atendidas)}</dd>
        </div>
        <div className="gestao-cartao">
          <dt>Tempo médio de atendimento</dt><dd>{duracao(indicadores.tempoMedioAtendimentoSegundos)}</dd>
        </div>
        <div className="gestao-cartao">
          <dt>Tempo médio de espera</dt><dd>{duracao(indicadores.tempoMedioEsperaSegundos)}</dd>
        </div>
      </dl>

      <section className="gestao-cartao" aria-labelledby="titulo-resumo-tipo">
        <h3 id="titulo-resumo-tipo">Resumo por tipo de senha</h3>
        <TabelaGestao titulo="Totais por tipo" colunas={['Tipo', 'Emitidas', 'Atendidas', 'Tempo médio de atendimento']}>
          {Object.entries(porTipo).map(([tipo, resumo]) => (
            <tr key={tipo}>
              <td>{tipo} · {tiposSenha[tipo]}</td>
              <td>{formatoNumero.format(resumo.emitidas)}</td>
              <td>{formatoNumero.format(resumo.atendidas)}</td>
              <td>{duracao(resumo.tempoMedioAtendimentoSegundos)}</td>
            </tr>
          ))}
        </TabelaGestao>
      </section>

      <section className="gestao-cartao" aria-labelledby="titulo-detalhes">
        <h3 id="titulo-detalhes">Detalhamento das senhas</h3>
        {senhas.length ? (
          <TabelaGestao titulo="Senhas do período" colunas={['Senha', 'Tipo', 'Emissão', 'Início', 'Finalização', 'Guichê']}>
            {senhas.map((senha) => (
              <tr key={senha.codigo}>
                <td>{senha.codigo}</td><td>{senha.tipo}</td>
                <td><Horario valor={senha.emitidaEm} /></td>
                <td><Horario valor={senha.inicioEm} /></td>
                <td><Horario valor={senha.fimEm} /></td>
                <td>{senha.guiche ?? '—'}</td>
              </tr>
            ))}
          </TabelaGestao>
        ) : <p className="gestao-vazio">Nenhuma senha no período.</p>}
      </section>

      <section className="gestao-cartao" aria-labelledby="titulo-auditoria">
        <h3 id="titulo-auditoria">Auditoria de atendimento</h3>
        {registros.length ? (
          <TabelaGestao titulo="Registros de auditoria" colunas={['Senha', 'Atendente', 'Guichê', '1ª chamada', '2ª chamada', 'Início', 'Finalização']}>
            {registros.map((registro) => (
              <tr key={registro.senha}>
                <td>{registro.senha}</td>
                <td>{registro.atendente?.nome ?? '—'}</td>
                <td>{registro.guiche ?? '—'}</td>
                <td><Horario valor={registro.primeiraChamadaEm} /></td>
                <td><Horario valor={registro.segundaChamadaEm} /></td>
                <td><Horario valor={registro.inicioEm} /></td>
                <td><Horario valor={registro.fimEm} /></td>
              </tr>
            ))}
          </TabelaGestao>
        ) : <p className="gestao-vazio">Nenhum registro de auditoria no período.</p>}
      </section>
    </div>
  );
}

export function Relatorios() {
  useTituloPagina('Relatórios e auditoria');
  const { requisitarPrivado } = useSessao();
  const { carregando, aviso, executar } = useOperacaoGestao();
  const [mensal, setMensal] = useState(false);
  const [data, setData] = useState(dataDeHoje);
  const [mes, setMes] = useState(() => dataDeHoje().slice(0, 7));
  const [resultado, setResultado] = useState(null);

  function consultar(evento) {
    evento.preventDefault();
    const recorte = new URLSearchParams(mensal ? { mes } : { data });
    const tipo = mensal ? 'mensal' : 'diario';
    setResultado(null);

    void executar(
      (signal) => Promise.all([
        requisitarPrivado(`/relatorios/${tipo}?${recorte}`, { signal }),
        requisitarPrivado(`/relatorios/auditoria?${recorte}`, { signal }),
      ]),
      ([relatorio, auditoria]) => setResultado({ relatorio, registros: auditoria.registros, mensal }),
      'Consulta concluída.',
    );
  }

  return (
    <section className="gestao" aria-labelledby="titulo-relatorios">
      <header className="gestao-cabecalho"><h1 id="titulo-relatorios">Relatórios e auditoria</h1></header>
      <form className="gestao-cartao operacao-formulario relatorio-filtros" onSubmit={consultar}>
        <fieldset>
          <legend>Período</legend>
          <div className="relatorio-periodos">
            <button type="button" className={mensal ? 'operacao-botao operacao-secundario' : 'operacao-botao'}
              aria-pressed={!mensal} disabled={carregando} onClick={() => setMensal(false)}>Diário</button>
            <button type="button" className={mensal ? 'operacao-botao' : 'operacao-botao operacao-secundario'}
              aria-pressed={mensal} disabled={carregando} onClick={() => setMensal(true)}>Mensal</button>
          </div>
        </fieldset>
        {mensal ? (
          <label>Mês<input key="mes" type="month" value={mes} placeholder="AAAA-MM" pattern="[0-9]{4}-[0-9]{2}" required disabled={carregando}
            onChange={(evento) => setMes(evento.target.value)} /></label>
        ) : (
          <label>Data<input key="data" type="date" value={data} required disabled={carregando}
            onChange={(evento) => setData(evento.target.value)} /></label>
        )}
        <button type="submit" className="operacao-botao" disabled={carregando}>Consultar</button>
        <span className="relatorio-fuso">Horário de Recife</span>
      </form>
      <AvisoGestao carregando={carregando} aviso={aviso} mensagemCarregando="Consultando relatório e auditoria…" />
      {resultado && <DetalhesRelatorio {...resultado} />}
    </section>
  );
}
