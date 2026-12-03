import { ordemTiposDaVez, proximoGrupoDaChamada } from '../src/utils/prioridade-fila.js';

const emitidasPorTipo = 100;
const probabilidadeAusencia = 0.05;
const tipos = ['SP', 'SE', 'SG'];
const duracoesEmMinutos = {
  SP: () => 10 + Math.random() * 10,
  SE: () => Math.random() < 0.95 ? 1 : 5,
  SG: () => 2 + Math.random() * 6,
};

const categorias = Object.fromEntries(tipos.map((tipo) => [tipo, {
  aguardando: emitidasPorTipo,
  atendidas: 0,
  naoAtendidas: 0,
  minutosAtendidos: 0,
}]));

let proximoGrupo = 'SP';
for (let chamada = 0; chamada < emitidasPorTipo * tipos.length; chamada++) {
  const tipo = ordemTiposDaVez(proximoGrupo).find((categoria) => categorias[categoria].aguardando > 0);
  const dados = categorias[tipo];
  dados.aguardando--;
  proximoGrupo = proximoGrupoDaChamada(tipo);

  if (Math.random() < probabilidadeAusencia) {
    dados.naoAtendidas++;
    continue;
  }

  dados.atendidas++;
  dados.minutosAtendidos += duracoesEmMinutos[tipo]();
}

const formatoMinutos = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const resumo = tipos.map((tipo) => {
  const { atendidas, naoAtendidas, minutosAtendidos } = categorias[tipo];
  return {
    Categoria: tipo,
    Emitidas: emitidasPorTipo,
    Atendidas: atendidas,
    'Não atendidas': naoAtendidas,
    'Tempo médio (min)': atendidas ? formatoMinutos.format(minutosAtendidos / atendidas) : '—',
  };
});

console.log('Simulação com dados fictícios');
console.table(resumo);
