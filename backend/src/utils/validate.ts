// Small validation helpers. Every value from the client goes through one of these.
import { badRequest } from './errors';

export function parseTconst(v: unknown): string {
  if (typeof v !== 'string' || !/^tt\d{1,10}$/.test(v)) throw badRequest('Invalid title id');
  return v;
}

export function parseNconst(v: unknown): string {
  if (typeof v !== 'string' || !/^nm\d{1,10}$/.test(v)) throw badRequest('Invalid name id');
  return v;
}

export function parseId(v: unknown): number {
  const n = Number(v);
  if (typeof v !== 'string' || !Number.isSafeInteger(n) || n < 1) throw badRequest('Invalid id');
  return n;
}

/** Required text (body fields, required query parameters). */
export function requireText(v: unknown, field: string, min = 1, max = 200): string {
  if (typeof v !== 'string') throw badRequest(`${field} is required`);
  const s = v.trim();
  if (s.length < min || s.length > max) {
    throw badRequest(`${field} must be ${min}-${max} characters`);
  }
  return s;
}

/** Optional text: missing/empty -> null. */
export function optionalText(v: unknown, field: string, max = 200): string | null {
  if (v === undefined || v === null || v === '') return null;
  return requireText(v, field, 1, max);
}

export function parseRating(v: unknown): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 10) {
    throw badRequest('rating must be an integer from 1 to 10');
  }
  return v;
}

export function parseEmail(v: unknown): string {
  const s = requireText(v, 'email', 3, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw badRequest('email is not valid');
  return s;
}

/** Makes % and _ in user text literal inside ILIKE. */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => '\\' + c);
}
