import { Router } from 'express';
import { auditoria, diario, mensal } from '../controllers/relatorios.controller.js';
import { autenticar, exigirGestor } from '../middlewares/auth.middleware.js';

export const relatorioRoutes = Router();

relatorioRoutes.use(autenticar, exigirGestor);
relatorioRoutes.use((_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});
relatorioRoutes.get('/diario', diario);
relatorioRoutes.get('/mensal', mensal);
relatorioRoutes.get('/auditoria', auditoria);
