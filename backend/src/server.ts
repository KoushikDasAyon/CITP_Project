// Entry point: `npm run dev` or `npm start` runs this file.
import { config } from './config';
import { createPool } from './db/pool';
import { createApp } from './app';

if (!config.databaseUrl || !config.jwtSecret) {
  console.error('DATABASE_URL and JWT_SECRET must be set in the .env file');
  process.exit(1);
}

const pool = createPool(config.databaseUrl);
const app = createApp(pool);

const server = app.listen(config.port, () => {
  console.log(`API running on ${config.publicUrl}/api`);
});

process.on('SIGINT', () => { server.close(); pool.end().then(() => process.exit(0)); });
