// Central error handling (requirement 2-D.5). Every error leaves the API in the SAME format:
// { "error": { "status": 404, "code": "not_found", "message": "..." } }
// Stack traces, SQL and database details are only logged on the server, never sent.
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors';
import type { ErrorBody } from '../dto';

function send(res: Response, status: number, code: string, message: string, details?: unknown) {
  const body: ErrorBody = { error: { status, code, message, ...(details ? { details } : {}) } };
  res.status(status).json(body);
}

export function notFoundHandler(_req: Request, res: Response) {
  send(res, 404, 'not_found', 'Route not found');
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) return send(res, err.status, err.code, err.message, err.details);
  if (err?.type === 'entity.parse.failed') return send(res, 400, 'bad_request', 'Body is not valid JSON');
  if (err?.type === 'entity.too.large') return send(res, 413, 'payload_too_large', 'Body is too large');
  // PostgreSQL error codes, translated to safe messages
  if (err?.code === '23505') return send(res, 409, 'conflict', 'Resource already exists');
  if (err?.code === '23503') return send(res, 404, 'not_found', 'Referenced resource does not exist');

  console.error(err);                                   // full details only in the server log
  send(res, 500, 'internal_error', 'Unexpected server error');
}
