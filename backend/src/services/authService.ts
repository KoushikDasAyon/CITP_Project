// Password hashing and login tokens (requirements 2-A.4, 2-C.6).
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';

const COST = 10; // bcrypt work factor. bcrypt adds a random salt to every hash automatically.

export const hashPassword = (password: string) => bcrypt.hash(password, COST);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

/** The token only contains the user id ("sub") and an expiry time, signed with JWT_SECRET. */
export function signToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: config.jwtExpiresInSeconds });
}

/** Returns the user id, or null if the token is invalid/expired. */
export function verifyToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (typeof payload === 'string' || !payload.sub) return null;
    const id = Number(payload.sub);
    return Number.isSafeInteger(id) ? id : null;
  } catch {
    return null;
  }
}
