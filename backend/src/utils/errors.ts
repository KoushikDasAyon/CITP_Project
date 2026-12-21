// One error type used everywhere. The error handler turns it into JSON.
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string) => new AppError(400, 'bad_request', msg);
export const unauthorized = (msg = 'Authentication required') => new AppError(401, 'unauthorized', msg);
export const notFound = (msg = 'Resource not found') => new AppError(404, 'not_found', msg);
export const conflict = (msg: string) => new AppError(409, 'conflict', msg);
