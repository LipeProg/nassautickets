import { Router } from 'express';
import { chamarProximaSenha, emitirSenha } from '../controllers/fila.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';

export const filaRoutes = Router();

filaRoutes.post('/senhas', emitirSenha);
filaRoutes.post('/fila/chamar', autenticar, chamarProximaSenha);
