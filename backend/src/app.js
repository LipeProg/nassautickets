import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { healthRoutes } from './routes/health.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());
app.use(healthRoutes);
