import { Router } from 'express';
import { consultarChamadas } from '../controllers/painel.controller.js';

export const painelRoutes = Router();

painelRoutes.get('/chamadas', consultarChamadas);
