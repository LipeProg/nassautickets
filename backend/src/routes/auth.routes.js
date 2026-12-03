import { Router } from 'express';
import { login, selecionarGuiche } from '../controllers/auth.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';

export const authRoutes = Router();

authRoutes.post('/login', login);
authRoutes.put('/guiche', autenticar, selecionarGuiche);
