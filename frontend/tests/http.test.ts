
// Data access layer: the fetch wrapper, with fetch replaced by a fake (no backend needed).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, buildUrl, request, setUnauthorizedHandler } from '../src/data/http';
import { tokenStorage } from '../src/data/tokenStorage';

// Mock localStorage for Vitest environment
const createMockStorage = () => {
  const store = new Map<string, string>();

  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, String(value)),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  };
};

const answer = (status: number, body?: unknown) =>
  Promise.resolve(
    new Response(
      body === undefined ? null : JSON.stringify(body),
      { status }
    )
  );

beforeEach(() => {
  // Provide localStorage before each test
  vi.stubGlobal('localStorage', createMockStorage());

  tokenStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  setUnauthorizedHandler(null);
});

describe('http client', () => {

  it('builds the URL and leaves out empty query values', () => {
    const url = buildUrl('/titles', {
      page: 2,
      pageSize: 12,
      q: '',
    });

    expect(url).toBe(
      'http://localhost:3000/api/titles?page=2&pageSize=12'
    );
  });

  it('sends the token as Bearer header', async () => {
    tokenStorage.set('abc');

    const fetchMock = vi.fn(() => answer(200, { ok: true }));

    vi.stubGlobal('fetch', fetchMock);

    await request('/users/me');

    const init = (
      fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    )[1];

    expect(
      (init.headers as Record<string, string>).Authorization
    ).toBe('Bearer abc');
  });

  it('turns the uniform error format into an ApiError', async () => {
    vi.stubGlobal('fetch', () =>
      answer(404, {
        error: {
          status: 404,
          code: 'not_found',
          message: 'Title not found',
        },
      })
    );

    await expect(request('/titles/tt1')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
      message: 'Title not found',
    });
  });

  it('204 gives no data', async () => {
    vi.stubGlobal('fetch', () => answer(204));

    await expect(
      request('/users/me', { method: 'DELETE' })
    ).resolves.toBeUndefined();
  });

  it('a server that cannot be reached gives a helpful message', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.reject(new TypeError('Failed to fetch'))
    );

    const error = await request('/titles').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);

    expect((error as ApiError).message).toMatch(/backend running/);
  });

  it('401 for a logged-in user calls the unauthorized handler', async () => {
    tokenStorage.set('old');

    const handler = vi.fn();

    setUnauthorizedHandler(handler);

    vi.stubGlobal('fetch', () =>
      answer(401, {
        error: {
          status: 401,
          code: 'unauthorized',
          message: 'Missing or invalid token',
        },
      })
    );

    await request('/users/me').catch(() => undefined);

    expect(handler).toHaveBeenCalledOnce();
  });

});
