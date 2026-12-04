import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
  quiet: true,
});

export const env = {
  port: Number(process.env.PORT ?? 3000),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET,
  bcryptCost: Number(process.env.BCRYPT_COST ?? 12),
  ignorarExpediente: process.env.NODE_ENV !== 'production' && process.env.IGNORAR_EXPEDIENTE === 'true',
  db: {
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    database: process.env.DB_NAME ?? 'nassautickets',
    user: process.env.DB_USER ?? 'nassautickets',
    password: process.env.DB_PASSWORD,
  },
};
