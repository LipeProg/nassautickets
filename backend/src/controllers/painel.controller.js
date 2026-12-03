import {
  consultarCursorInicial, listarChamadasApos, listarUltimasChamadas,
} from '../repositories/painel.repository.js';
import { identificador } from '../utils/validacao.js';

function apresentarChamada(chamada) {
  return { eventoId: `${chamada.codigo}:${chamada.tentativa}`, ...chamada };
}

export async function consultarChamadas(request, response) {
  const depoisDe = request.query.depoisDe;
  const inicial = depoisDe === undefined;
  const cursor = inicial ? await consultarCursorInicial()
    : depoisDe === '0' ? '0' : identificador(depoisDe, 'depoisDe');
  const eventos = inicial ? [] : await listarChamadasApos(cursor);
  const chamadas = await listarUltimasChamadas();

  response.set('Cache-Control', 'no-store').json({
    chamadas: chamadas.map(apresentarChamada),
    eventos: eventos.map(({ cursorId, ...chamada }) => apresentarChamada(chamada)),
    cursor: eventos.at(-1)?.cursorId ?? cursor,
  });
}
