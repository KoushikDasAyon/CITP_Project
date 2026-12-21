// /api/search/...  Search needs a logged-in user, because the DB functions store search history.
import { Router } from 'express';
import type { Pool } from 'pg';
import { requireAuth } from '../middleware/auth';
import { createMovieRepository } from '../repositories/movieRepository';
import { toTitleSummary } from '../mappers/mappers';
import { pageOf, parsePaging } from '../utils/paging';
import { badRequest } from '../utils/errors';
import { optionalText, requireText } from '../utils/validate';

export function searchRoutes(pool: Pool) {
  const movies = createMovieRepository(pool);
  const router = Router();
  router.use(requireAuth);

  // GET /api/search/titles?q=text
  router.get('/titles', async (req, res) => {
    const q = requireText(req.query.q, 'q', 1, 100);
    const paging = parsePaging(req.query);
    const rows = await movies.searchTitles(req.userId!, q, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toTitleSummary));
  });

  // GET /api/search/structured?title=&plot=&characters=&person=   (at least one)
  router.get('/structured', async (req, res) => {
    const title = optionalText(req.query.title, 'title', 100);
    const plot = optionalText(req.query.plot, 'plot', 100);
    const characters = optionalText(req.query.characters, 'characters', 100);
    const person = optionalText(req.query.person, 'person', 100);
    if (!title && !plot && !characters && !person) throw badRequest('Give at least one search field');
    const paging = parsePaging(req.query);
    const rows = await movies.structuredSearch(
      req.userId!, title ?? '', plot ?? '', characters ?? '', person ?? '', paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toTitleSummary));
  });

  // GET /api/search/keywords?q=word1 word2&mode=exact|best|weighted
  router.get('/keywords', async (req, res) => {
    const q = requireText(req.query.q, 'q', 1, 100);
    const mode = req.query.mode === undefined ? 'best' : req.query.mode;
    if (mode !== 'exact' && mode !== 'best' && mode !== 'weighted') {
      throw badRequest("mode must be 'exact', 'best' or 'weighted'");
    }
    const keywords = q.toLowerCase().split(/\s+/).slice(0, 10);   // at most 10 keywords
    const paging = parsePaging(req.query);
    const rows = await movies.keywordSearch(mode, req.userId!, keywords, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toTitleSummary));
  });

  return router;
}
