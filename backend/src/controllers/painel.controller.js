import { listarUltimasChamadas } from '../repositories/painel.repository.js';

export async function consultarChamadas(_request, response) {
  const chamadas = (await listarUltimasChamadas()).map((chamada) => ({
    eventoId: `${chamada.codigo}:${chamada.tentativa}`,
    ...chamada,
  }));

  response.set('Cache-Control', 'no-store').json({ chamadas });
}
