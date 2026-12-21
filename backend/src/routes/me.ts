// /api/users/me/...  Only the logged-in user's OWN data.
// (Authorisation: there is no /users/:id, so a user can never address someone else's data.)
import { Router } from 'express';
import type { Pool } from 'pg';
import { withTransaction } from '../db/transaction';
import { createFrameworkRepository, type BookmarkKind } from '../repositories/frameworkRepository';
import { createMovieRepository } from '../repositories/movieRepository';
import {
  toHistory, toNameBookmark, toRating, toTitleBookmark, toUser,
} from '../mappers/mappers';
import type { BookmarkDto } from '../dto';
import type { BookmarkRow } from '../mappers/mappers';
import { pageOf, parsePaging } from '../utils/paging';
import { notFound } from '../utils/errors';
import { optionalText, parseEmail, parseId, parseNconst, parseRating, parseTconst } from '../utils/validate';

export function meRoutes(pool: Pool) {
  const framework = createFrameworkRepository(pool);
  const movies = createMovieRepository(pool);
  const router = Router();

  // ---------- the user itself ----------
  router.get('/', async (req, res) => {
    const user = await framework.findUserById(req.userId!);
    if (!user) throw notFound('User not found');
    res.json(toUser(user));
  });

  // PUT /api/users/me   { email }
  router.put('/', async (req, res) => {
    const user = await framework.updateEmail(req.userId!, parseEmail(req.body?.email));
    if (!user) throw notFound('User not found');
    res.json(toUser(user));
  });

  // DELETE /api/users/me   -> several deletes that must succeed or fail TOGETHER
  router.delete('/', async (req, res) => {
    if (!(await framework.findUserById(req.userId!))) throw notFound('User not found');
    // delete_user() withdraws all ratings and deletes the user: all or nothing
    await withTransaction(pool, (client) => createFrameworkRepository(client).deleteUser(req.userId!));
    res.status(204).end();
  });

  // ---------- search history ----------
  router.get('/search-history', async (req, res) => {
    const paging = parsePaging(req.query);
    const rows = await framework.listHistory(req.userId!, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toHistory));
  });

  router.delete('/search-history', async (req, res) => {
    await framework.clearHistory(req.userId!);
    res.status(204).end();
  });

  router.delete('/search-history/:id', async (req, res) => {
    const ok = await framework.deleteHistoryItem(req.userId!, parseId(req.params.id));
    if (!ok) throw notFound('Search history item not found');
    res.status(204).end();
  });

  // ---------- bookmarks (titles and names work the same way) ----------
  const kinds: {
    kind: BookmarkKind; path: string; parse: (v: unknown) => string;
    exists: (id: string) => Promise<unknown>; map: (r: BookmarkRow) => BookmarkDto<unknown>;
  }[] = [
    { kind: 'title', path: 'titles', parse: parseTconst, exists: (id: string) => movies.getTitle(id), map: toTitleBookmark },
    { kind: 'name', path: 'names', parse: parseNconst, exists: (id: string) => movies.getName(id), map: toNameBookmark },
  ];

  for (const k of kinds) {
    router.get(`/bookmarks/${k.path}`, async (req, res) => {
      const paging = parsePaging(req.query);
      const rows = await framework.listBookmarks(k.kind, req.userId!, paging.limit, paging.offset);
      res.json(pageOf(req, rows, paging, k.map));
    });

    router.get(`/bookmarks/${k.path}/:id`, async (req, res) => {
      const row = await framework.getBookmark(k.kind, req.userId!, k.parse(req.params.id));
      if (!row) throw notFound('Bookmark not found');
      res.json(k.map(row));
    });

    // PUT = create (201) or update the note (200). Body: { "note": "optional text" }
    router.put(`/bookmarks/${k.path}/:id`, async (req, res) => {
      const id = k.parse(req.params.id);
      const note = optionalText(req.body?.note, 'note', 500);
      if (!(await k.exists(id))) throw notFound('Title or name not found');
      const existed = await framework.getBookmark(k.kind, req.userId!, id);
      await framework.saveBookmark(k.kind, req.userId!, id, note);
      const saved = await framework.getBookmark(k.kind, req.userId!, id);
      res.status(existed ? 200 : 201).json(k.map(saved!));
    });

    router.delete(`/bookmarks/${k.path}/:id`, async (req, res) => {
      const ok = await framework.deleteBookmark(k.kind, req.userId!, k.parse(req.params.id));
      if (!ok) throw notFound('Bookmark not found');
      res.status(204).end();
    });
  }

  // ---------- ratings ----------
  router.get('/ratings', async (req, res) => {
    const paging = parsePaging(req.query);
    const rows = await framework.listRatings(req.userId!, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toRating));
  });

  router.get('/ratings/:tconst', async (req, res) => {
    const row = await framework.getRating(req.userId!, parseTconst(req.params.tconst));
    if (!row) throw notFound('Rating not found');
    res.json(toRating(row));
  });

  // DELETE /api/users/me/ratings/:tconst   -> withdraws the vote from the title's average
  router.delete('/ratings/:tconst', async (req, res) => {
    const removed = await framework.removeRating(req.userId!, parseTconst(req.params.tconst));
    if (!removed) throw notFound('Rating not found');
    res.status(204).end();
  });

  // PUT /api/users/me/ratings/:tconst   { "rating": 1..10 }  -> 201 first time, 200 when changed
  router.put('/ratings/:tconst', async (req, res) => {
    const tconst = parseTconst(req.params.tconst);
    const rating = parseRating(req.body?.rating);
    if (!(await movies.getTitle(tconst))) throw notFound('Title not found');

    // rate() + reading the result back run on ONE client in ONE transaction
    const { existed, saved } = await withTransaction(pool, async (client) => {
      const repo = createFrameworkRepository(client);
      const before = await repo.getRating(req.userId!, tconst);
      await repo.rate(req.userId!, tconst, rating);
      return { existed: !!before, saved: await repo.getRating(req.userId!, tconst) };
    });
    res.status(existed ? 200 : 201).json(toRating(saved!));
  });

  return router;
}
