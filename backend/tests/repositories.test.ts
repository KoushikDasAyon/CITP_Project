// 2-E.2  DATABASE tests. Every test runs inside BEGIN ... ROLLBACK, so the database
// is unchanged afterwards and repeated runs give the same result.
import { afterAll, beforeEach, afterEach, describe, expect, it } from 'vitest';
import type { PoolClient } from 'pg';
import { config } from '../src/config';
import { createPool } from '../src/db/pool';
import { createFrameworkRepository } from '../src/repositories/frameworkRepository';
import { createMovieRepository } from '../src/repositories/movieRepository';

const pool = createPool(config.databaseUrl);
let client: PoolClient;

beforeEach(async () => { client = await pool.connect(); await client.query('BEGIN'); });
afterEach(async () => { await client.query('ROLLBACK'); client.release(); });
afterAll(async () => { await pool.end(); });

describe('movieRepository', () => {
  it('lists titles with limit/offset and reads one title', async () => {
    const movies = createMovieRepository(client);
    const rows = await movies.listTitles(3, 0);
    expect(rows.length).toBe(3);
    const one = await movies.getTitle(rows[0].tconst);
    expect(one?.primarytitle).toBe(rows[0].primarytitle);
  });

  it('returns undefined for an unknown title', async () => {
    expect(await createMovieRepository(client).getTitle('tt0000000000')).toBeUndefined();
  });
});

describe('frameworkRepository', () => {
  it('creates a user and a bookmark, then both disappear on rollback', async () => {
    const fw = createFrameworkRepository(client);
    const movies = createMovieRepository(client);
    const user = await fw.createUser('repo_test_user', 'repo@test.dk', 'not-a-real-hash');
    const [title] = await movies.listTitles(1, 0);

    await fw.saveBookmark('title', user.userid, title.tconst, 'my note');
    const bm = await fw.getBookmark('title', user.userid, title.tconst);
    expect(bm?.note).toBe('my note');

    await fw.saveBookmark('title', user.userid, title.tconst, 'changed');   // update path
    expect((await fw.getBookmark('title', user.userid, title.tconst))?.note).toBe('changed');

    expect(await fw.deleteBookmark('title', user.userid, title.tconst)).toBe(true);
    expect(await fw.getBookmark('title', user.userid, title.tconst)).toBeUndefined();
  });
});
