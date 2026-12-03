import { listarAuditoriaDoPeriodo, listarSenhasDoPeriodo } from '../repositories/relatorios.repository.js';
import { ErroHttp } from '../utils/erro-http.js';
import { validarCampos } from '../utils/validacao.js';

const fuso = 'America/Recife';
const formatoFuso = new Intl.DateTimeFormat('en', { timeZone: fuso, timeZoneName: 'longOffset' });

function construirPeriodo(valor, campo) {
  const mensal = campo === 'mes';
  const formato = mensal ? /^\d{4}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/;
  const erro = new ErroHttp(400, mensal ? 'Informe mes no formato AAAA-MM.' : 'Informe data no formato AAAA-MM-DD.');
  if (typeof valor !== 'string' || !formato.test(valor)) throw erro;

  const inicioLocal = mensal ? `${valor}-01` : valor;
  const calendario = new Date(`${inicioLocal}T00:00:00Z`);
  if (Number.isNaN(calendario.getTime()) || calendario.getUTCFullYear() < 1000 ||
      !calendario.toISOString().startsWith(`${inicioLocal}T`)) throw erro;

  if (mensal) calendario.setUTCMonth(calendario.getUTCMonth() + 1);
  else calendario.setUTCDate(calendario.getUTCDate() + 1);
  if (calendario.getUTCFullYear() > 9999) throw erro;

  const fimLocal = calendario.toISOString().slice(0, 10);
  return {
    periodo: { inicio: inicioLocal, fimExclusivo: fimLocal, fuso },
    intervalo: { inicio: meiaNoiteEmRecife(inicioLocal), fim: meiaNoiteEmRecife(fimLocal) },
  };
}

function meiaNoiteEmRecife(data) {
  const referencia = new Date(`${data}T12:00:00Z`);
  const deslocamento = formatoFuso.formatToParts(referencia)
    .find(({ type }) => type === 'timeZoneName').value.replace('GMT', '');
  const [hora = 0, minuto = 0, segundo = 0] = deslocamento
    ? deslocamento.slice(1).split(':').map(Number)
    : [];
  const segundosDoFuso = (hora * 3600 + minuto * 60 + segundo) * (deslocamento.startsWith('-') ? -1 : 1);
  return new Date(Date.parse(`${data}T00:00:00Z`) - segundosDoFuso * 1000);
}

function mediaEmSegundos(totalEmMs, quantidade) {
  return quantidade ? Number((totalEmMs / quantidade / 1000).toFixed(2)) : null;
}

export async function consultarRelatorio(dados, campo) {
  const { [campo]: { periodo, intervalo } } = validarCampos(dados, { [campo]: construirPeriodo });
  const registros = await listarSenhasDoPeriodo(intervalo);
  const totais = { emitidas: 0, atendidas: 0 };
  const porTipo = {
    SP: { emitidas: 0, atendidas: 0, duracaoEmMs: 0 },
    SE: { emitidas: 0, atendidas: 0, duracaoEmMs: 0 },
    SG: { emitidas: 0, atendidas: 0, duracaoEmMs: 0 },
  };
  let duracaoEmMs = 0;
  let esperaEmMs = 0;

  const senhas = registros.map(({ emitidaNoPeriodo, atendidaNoPeriodo, ...senha }) => {
    const resumo = porTipo[senha.tipo];
    if (Number(emitidaNoPeriodo) === 1) {
      totais.emitidas++;
      resumo.emitidas++;
    }
    if (Number(atendidaNoPeriodo) === 1) {
      const duracao = senha.fimEm - senha.inicioEm;
      totais.atendidas++;
      resumo.atendidas++;
      resumo.duracaoEmMs += duracao;
      duracaoEmMs += duracao;
      esperaEmMs += senha.inicioEm - senha.emitidaEm;
    }
    return senha;
  });

  return {
    periodo,
    totais,
    porTipo: Object.fromEntries(Object.entries(porTipo).map(([tipo, resumo]) => [tipo, {
      emitidas: resumo.emitidas,
      atendidas: resumo.atendidas,
      tempoMedioAtendimentoSegundos: mediaEmSegundos(resumo.duracaoEmMs, resumo.atendidas),
    }])),
    indicadores: {
      tempoMedioAtendimentoSegundos: mediaEmSegundos(duracaoEmMs, totais.atendidas),
      tempoMedioEsperaSegundos: mediaEmSegundos(esperaEmMs, totais.atendidas),
    },
    senhas,
  };
}

export async function consultarAuditoria(dados) {
  const campo = Object.hasOwn(dados, 'mes') ? 'mes' : 'data';
  const { [campo]: { periodo, intervalo } } = validarCampos(dados, { [campo]: construirPeriodo });
  const registros = (await listarAuditoriaDoPeriodo(intervalo)).map(({ atendenteId, atendenteNome, ...registro }) => ({
    ...registro,
    atendente: atendenteId === null ? null : { id: atendenteId, nome: atendenteNome },
  }));

  return { periodo, registros };
}
