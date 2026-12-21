// The ONE place that calls fetch() for our backend.
//  - builds the URL (base address + path + query parameters)
//  - adds the login token as "Authorization: Bearer <token>"
//  - turns the backend's uniform error format into an ApiError
import type { ErrorBody } from '@contract/dto';
import { config } from '../config';
import { tokenStorage } from './tokenStorage';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

type Query = Record<string, string | number | undefined | null>;
interface Options { method?: string; query?: Query; body?: unknown }

// Set by the AuthContext: called when the backend says "401" for a logged-in user (token expired).
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) { onUnauthorized = handler; }

export function buildUrl(path: string, query?: Query): string {
  const url = new URL(config.apiUrl.replace(/\/$/, '') + path);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  return url.toString();
}

export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const token = tokenStorage.get();
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    // fetch only throws when the server cannot be reached at all
    throw new ApiError(0, 'network', 'Cannot reach the server. Is the backend running?');
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data as ErrorBody | null)?.error;
    if (response.status === 401 && token && onUnauthorized) onUnauthorized();
    throw new ApiError(response.status, error?.code ?? 'error', error?.message ?? `Request failed (${response.status})`);
  }
  return data as T;
}
