import { pool } from '../config/database.js';

export async function checkDatabaseConnection() {
  await pool.query({ sql: 'SELECT 1', timeout: 3000 });
}
