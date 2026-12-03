import { Router } from 'express';
import * as guiches from '../controllers/guiches.controller.js';
import { autenticar, exigirGestor } from '../middlewares/auth.middleware.js';

export const guicheRoutes = Router();

guicheRoutes.use(autenticar);
guicheRoutes.get('/disponiveis', guiches.listarDisponiveis);
guicheRoutes.use(exigirGestor);
guicheRoutes.get('/', guiches.listar);
guicheRoutes.post('/', guiches.cadastrar);
guicheRoutes.get('/:id', guiches.consultar);
guicheRoutes.patch('/:id', guiches.atualizar);
guicheRoutes.delete('/:id', guiches.desativar);
