// /api/titles  (read-only IMDB data, public)
import { Router } from 'express';
import type { Pool } from 'pg';
import { createMovieRepository } from '../repositories/movieRepository';
import { toCastMember, toTitleDetail, toTitleListItem, toTitleSummary } from '../mappers/mappers';
import { pageOf, parsePaging } from '../utils/paging';
import { notFound } from '../utils/errors';
import { parseTconst } from '../utils/validate';

export function titleRoutes(pool: Pool) {
  const movies = createMovieRepository(pool);
  const router = Router();

  // GET /api/titles?page=&pageSize=
  router.get('/', async (req, res) => {
    const paging = parsePaging(req.query);
    const rows = await movies.listTitles(paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toTitleListItem));
  });

  // GET /api/titles/:tconst
  router.get('/:tconst', async (req, res) => {
    const row = await movies.getTitle(parseTconst(req.params.tconst));
    if (!row) throw notFound('Title not found');
    res.json(toTitleDetail(row));
  });

  // GET /api/titles/:tconst/cast
  router.get('/:tconst/cast', async (req, res) => {
    const tconst = parseTconst(req.params.tconst);
    if (!(await movies.getTitle(tconst))) throw notFound('Title not found');
    const paging = parsePaging(req.query);
    const rows = await movies.getCast(tconst, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toCastMember));
  });

  // GET /api/titles/:tconst/similar
  router.get('/:tconst/similar', async (req, res) => {
    const tconst = parseTconst(req.params.tconst);
    if (!(await movies.getTitle(tconst))) throw notFound('Title not found');
    const paging = parsePaging(req.query);
    const rows = await movies.getSimilar(tconst, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toTitleSummary));
  });

  return router;
}
