// POST /api/auth/login  -> { token, user }
import { Router } from 'express';
import type { Pool } from 'pg';
import { createFrameworkRepository } from '../repositories/frameworkRepository';
import { signToken, verifyPassword } from '../services/authService';
import { toUser } from '../mappers/mappers';
import { unauthorized } from '../utils/errors';
import { requireText } from '../utils/validate';
import type { LoginDto } from '../dto';

export function authRoutes(pool: Pool) {
  const users = createFrameworkRepository(pool);
  const router = Router();

  router.post('/login', async (req, res) => {
    const username = requireText(req.body?.username, 'username', 1, 50);
    const password = requireText(req.body?.password, 'password', 1, 100);
    const user = await users.findUserByUsername(username);
    // same message for "unknown user" and "wrong password" (do not reveal which)
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      throw unauthorized('Wrong username or password');
    }
    const body: LoginDto = { token: signToken(user.userid), user: toUser(user) };
    res.json(body);
  });

  return router;
}
