import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  ...env.db,
  timezone: 'Z',
  connectionLimit: 10,
  connectTimeout: 3000,
  waitForConnections: false,
});
