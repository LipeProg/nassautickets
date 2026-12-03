import { realizarLogin, vincularGuiche } from '../services/auth.service.js';

export async function login(request, response) {
  response.set('Cache-Control', 'no-store').json(await realizarLogin(request.body));
}

export async function selecionarGuiche(request, response) {
  response.set('Cache-Control', 'no-store').json(await vincularGuiche(request.body, request.auth));
}
