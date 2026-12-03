import { Router } from 'express';
import * as atendentes from '../controllers/atendentes.controller.js';
import { autenticar, exigirGestor } from '../middlewares/auth.middleware.js';

export const atendenteRoutes = Router();

atendenteRoutes.use(autenticar, exigirGestor);
atendenteRoutes.get('/', atendentes.listar);
atendenteRoutes.post('/', atendentes.cadastrar);
atendenteRoutes.get('/:id', atendentes.consultar);
atendenteRoutes.patch('/:id', atendentes.atualizar);
atendenteRoutes.delete('/:id', atendentes.desativar);
