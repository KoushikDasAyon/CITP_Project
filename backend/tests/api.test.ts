// 2-E.3  API tests over HTTP. supertest calls the Express app directly - no server started by hand.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { config } from '../src/config';
import { createPool } from '../src/db/pool';
import { createApp } from '../src/app';

const pool = createPool(config.databaseUrl);
const app = createApp(pool);

const username = `api_test_${Date.now()}`;
let token = '';
let tconst = '';

beforeAll(async () => {
  const reg = await request(app).post('/api/users')
    .send({ username, email: `${username}@test.dk`, password: 'correct-horse-1' });
  expect(reg.status).toBe(201);
  const login = await request(app).post('/api/auth/login').send({ username, password: 'correct-horse-1' });
  token = login.body.token;
  const list = await request(app).get('/api/titles?pageSize=1');
  tconst = list.body.items[0].tconst;
});

afterAll(async () => {
  await request(app).delete('/api/users/me').set('Authorization', `Bearer ${token}`); // clean up
  await pool.end();
});

const auth = () => ({ Authorization: `Bearer ${token}` });

describe('read of IMDB data', () => {
  it('GET /api/titles/:tconst returns a self-descriptive title', async () => {
    const res = await request(app).get(`/api/titles/${tconst}`);
    expect(res.status).toBe(200);
    expect(res.body.url).toContain(`/api/titles/${tconst}`);
    expect(res.body.cast).toContain('/cast');
    expect(Array.isArray(res.body.genres)).toBe(true);
  });

  it('unknown title -> 404 in the uniform error format', async () => {
    const res = await request(app).get('/api/titles/tt0000000000');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });

  it('invalid id -> 400, and no SQL or stack trace in the body', async () => {
    const res = await request(app).get("/api/titles/tt1'; DROP TABLE title;--");
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toMatch(/select|stack|at /i);
  });
});

describe('paged listing', () => {
  it('page 1 has a next link and no prev link; page 2 has both', async () => {
    const p1 = await request(app).get('/api/titles?pageSize=2');
    expect(p1.body.items).toHaveLength(2);
    expect(p1.body.prev).toBeNull();
    expect(p1.body.next).not.toBeNull();
    const p2 = await request(app).get(new URL(p1.body.next).pathname + new URL(p1.body.next).search);
    expect(p2.body.page).toBe(2);
    expect(p2.body.prev).not.toBeNull();
  });

  it('too large pageSize falls back to the default', async () => {
    const res = await request(app).get('/api/titles?pageSize=100000');
    expect(res.body.pageSize).toBe(20);
    expect(res.body.items.length).toBeLessThanOrEqual(20);
  });
});

describe('write of framework data', () => {
  it('PUT bookmark creates (201), GET reads it, DELETE removes it (204)', async () => {
    const put = await request(app).put(`/api/users/me/bookmarks/titles/${tconst}`)
      .set(auth()).send({ note: 'see later' });
    expect(put.status).toBe(201);
    expect(put.body.note).toBe('see later');
    const list = await request(app).get('/api/users/me/bookmarks/titles').set(auth());
    expect(list.body.items).toHaveLength(1);
    const del = await request(app).delete(`/api/users/me/bookmarks/titles/${tconst}`).set(auth());
    expect(del.status).toBe(204);
  });

  it('PUT rating creates (201), changes (200), DELETE withdraws (204)', async () => {
    const url = `/api/users/me/ratings/${tconst}`;
    const before = (await request(app).get(`/api/titles/${tconst}`)).body.numVotes;
    const a = await request(app).put(url).set(auth()).send({ rating: 8 });
    expect(a.status).toBe(201);
    const b = await request(app).put(url).set(auth()).send({ rating: 3 });
    expect(b.status).toBe(200);
    expect(b.body.rating).toBe(3);
    const mid = (await request(app).get(`/api/titles/${tconst}`)).body.numVotes;
    expect(mid).toBe(before + 1);                         // changing a vote does not add a vote
    expect((await request(app).delete(url).set(auth())).status).toBe(204);
    const after = (await request(app).get(`/api/titles/${tconst}`)).body.numVotes;
    expect(after).toBe(before);                           // withdrawn: back to the start
  });

  it('a search is stored in the search history of the user', async () => {
    const s = await request(app).get('/api/search/titles?q=the&pageSize=2').set(auth());
    expect(s.status).toBe(200);
    const h = await request(app).get('/api/users/me/search-history').set(auth());
    expect(h.body.items[0].searchText).toBe('the');
  });

  it('rating outside 1..10 -> 400', async () => {
    const res = await request(app).put(`/api/users/me/ratings/${tconst}`).set(auth()).send({ rating: 11 });
    expect(res.status).toBe(400);
  });
});

describe('unauthorised requests are rejected', () => {
  it('no token -> 401', async () => {
    const res = await request(app).get('/api/users/me/bookmarks/titles');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthorized');
  });

  it('bad token on search -> 401', async () => {
    const res = await request(app).get('/api/search/titles?q=love').set('Authorization', 'Bearer abc');
    expect(res.status).toBe(401);
  });

  it('wrong password -> 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ username, password: 'wrong-password' });
    expect(res.status).toBe(401);
  });
});

describe('CORS', () => {
  it('answers the preflight for the allowed frontend origin', async () => {
    const res = await request(app).options('/api/titles')
      .set('Origin', config.corsOrigins[0]).set('Access-Control-Request-Method', 'GET');
    expect(res.headers['access-control-allow-origin']).toBe(config.corsOrigins[0]);
  });
});
