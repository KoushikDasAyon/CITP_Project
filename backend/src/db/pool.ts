// ONE connection pool for the whole application (requirement 2-D.3).
import { Pool } from 'pg';

/** Anything that can run a query: the Pool itself OR a single client inside a transaction. */
export type Queryable = Pick<Pool, 'query'>;

export function createPool(connectionString: string): Pool {
  const pool = new Pool({ connectionString, max: 10 });
  // An idle client can fail (e.g. DB restarted). Log it instead of crashing.
  pool.on('error', (err) => console.error('Idle DB client error:', err.message));
  return pool;
}
