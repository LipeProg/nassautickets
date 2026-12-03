import { Router } from 'express';
import {
  consultarAtendimentoAtual, consultarAtendimentoPorSenha, executarTransicao,
} from '../controllers/atendimentos.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';

export const atendimentoRoutes = Router();

atendimentoRoutes.use(autenticar);
atendimentoRoutes.get('/atual', consultarAtendimentoAtual);
atendimentoRoutes.get('/:senhaId', consultarAtendimentoPorSenha);
atendimentoRoutes.post('/:senhaId/rechamar', executarTransicao('rechamar'));
atendimentoRoutes.post('/:senhaId/iniciar', executarTransicao('iniciar'));
atendimentoRoutes.post('/:senhaId/finalizar', executarTransicao('finalizar'));
atendimentoRoutes.post('/:senhaId/nao-comparecimento', executarTransicao('registrarAusencia'));
