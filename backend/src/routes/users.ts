// /api/users            POST  = register (public)
// /api/users/me/...     everything of the logged-in user (see me.ts)
import { Router } from 'express';
import type { Pool } from 'pg';
import { requireAuth } from '../middleware/auth';
import { createFrameworkRepository } from '../repositories/frameworkRepository';
import { hashPassword } from '../services/authService';
import { toUser } from '../mappers/mappers';
import { parseEmail, requireText } from '../utils/validate';
import { meRoutes } from './me';

export function usersRoutes(pool: Pool) {
  const users = createFrameworkRepository(pool);
  const router = Router();

  // POST /api/users   { username, email, password }  -> 201
  router.post('/', async (req, res) => {
    const username = requireText(req.body?.username, 'username', 3, 50);
    const email = parseEmail(req.body?.email);
    const password = requireText(req.body?.password, 'password', 8, 100);
    const user = await users.createUser(username, email, await hashPassword(password));
    const dto = toUser(user);
    res.status(201).location(dto.url).json(dto);
  });

  // Everything under /me requires a valid token.
  router.use('/me', requireAuth, meRoutes(pool));

  return router;
}
