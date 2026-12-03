import { checkDatabaseConnection } from '../repositories/health.repository.js';

export async function getHealth(_request, response) {
  try {
    await checkDatabaseConnection();
  } catch {
    return response.status(503).json({ api: 'ok', database: 'unavailable' });
  }

  return response.json({ api: 'ok', database: 'ok' });
}
