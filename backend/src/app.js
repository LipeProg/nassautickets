import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { tratarErros } from './middlewares/erros.middleware.js';
import { atendenteRoutes } from './routes/atendentes.routes.js';
import { atendimentoRoutes } from './routes/atendimentos.routes.js';
import { authRoutes } from './routes/auth.routes.js';
import { filaRoutes } from './routes/fila.routes.js';
import { guicheRoutes } from './routes/guiches.routes.js';
import { healthRoutes } from './routes/health.routes.js';
import { painelRoutes } from './routes/painel.routes.js';
import { relatorioRoutes } from './routes/relatorios.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());
app.use(healthRoutes);
app.use('/auth', authRoutes);
app.use('/atendentes', atendenteRoutes);
app.use('/atendimentos', atendimentoRoutes);
app.use('/guiches', guicheRoutes);
app.use('/painel', painelRoutes);
app.use('/relatorios', relatorioRoutes);
app.use(filaRoutes);
app.use(tratarErros);
