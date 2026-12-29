// Builds the Express app. The pool is handed IN (dependency injection, requirement 2-C.5),
// so tests can create the app with a test pool and no real server.
//
// MIDDLEWARE ORDER (requirement 2-C.7) - top to bottom:
//   1. cors            - first, so even error answers carry CORS headers and preflight (OPTIONS) is answered early
//   2. express.json    - parses the JSON body (size limited); parse errors go to the error handler
//   3. routers         - each router adds its own requireAuth where needed
//   4. notFoundHandler - nothing matched -> 404 in our error format
//   5. errorHandler    - LAST: catches everything thrown above
import express from 'express';
import cors from 'cors';
import type { Pool } from 'pg';
import { config } from './config';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/auth';
import { usersRoutes } from './routes/users';
import { titleRoutes } from './routes/titles';
import { nameRoutes } from './routes/names';
import { searchRoutes } from './routes/search';

export function createApp(pool: Pool) {
  const app = express();
  app.disable('x-powered-by');

  app.use(cors({
    origin: config.corsOrigins,                              // only the frontend origin(s)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,                                             // browser may cache preflight 10 min
  }));
  app.use(express.json({ limit: '10kb' }));
  
//Create API endpoint
  app.get('/api/health', (_req, res) => { res.json({ status: 'ok' }); });
  app.use('/api/auth', authRoutes(pool));
  app.use('/api/users', usersRoutes(pool));
  app.use('/api/titles', titleRoutes(pool));
  app.use('/api/names', nameRoutes(pool));
  app.use('/api/search', searchRoutes(pool));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
