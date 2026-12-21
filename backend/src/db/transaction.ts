// Runs several queries on ONE client as a single unit (requirement 2-D.4).
import type { Pool, PoolClient } from 'pg';

export async function withTransaction<T>(
  pool: Pool,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK'); // undo everything if any step failed
    throw err;
  } finally {
    client.release();               // always give the client back to the pool
  }
}
