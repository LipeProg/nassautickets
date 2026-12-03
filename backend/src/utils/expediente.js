const formatoRecife = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Recife',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

export function obterHorarioOperacional() {
  const instante = new Date();
  const { year, month, day, hour } = Object.fromEntries(
    formatoRecife.formatToParts(instante).map(({ type, value }) => [type, value]),
  );
  const hora = Number(hour);

  return {
    instante,
    dataOperacional: `${year}-${month}-${day}`,
    aberto: hora >= 7 && hora < 17,
    encerradoHoje: hora >= 17,
  };
}
