// /api/names  (read-only IMDB data, public)
import { Router } from 'express';
import type { Pool } from 'pg';
import { createMovieRepository } from '../repositories/movieRepository';
import { toCoPlayer, toNameDetail, toNameSummary, toWord } from '../mappers/mappers';
import { pageOf, parsePaging } from '../utils/paging';
import { notFound } from '../utils/errors';
import { optionalText, parseNconst } from '../utils/validate';

export function nameRoutes(pool: Pool) {
  const movies = createMovieRepository(pool);
  const router = Router();

  // GET /api/names?q=text&page=&pageSize=      (q is optional: part of a name)
  router.get('/', async (req, res) => {
    const q = optionalText(req.query.q, 'q', 100);
    const paging = parsePaging(req.query);
    const rows = await movies.listNames(q, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toNameSummary));
  });

  // GET /api/names/:nconst
  router.get('/:nconst', async (req, res) => {
    const row = await movies.getName(parseNconst(req.params.nconst));
    if (!row) throw notFound('Name not found');
    res.json(toNameDetail(row));
  });

  // GET /api/names/:nconst/coplayers
  router.get('/:nconst/coplayers', async (req, res) => {
    const person = await movies.getName(parseNconst(req.params.nconst));
    if (!person) throw notFound('Name not found');
    const paging = parsePaging(req.query);
    const rows = await movies.getCoplayers(person.primaryname, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toCoPlayer));
  });

  // GET /api/names/:nconst/words
  router.get('/:nconst/words', async (req, res) => {
    const person = await movies.getName(parseNconst(req.params.nconst));
    if (!person) throw notFound('Name not found');
    const paging = parsePaging(req.query);
    const rows = await movies.getPersonWords(person.primaryname, paging.limit, paging.offset);
    res.json(pageOf(req, rows, paging, toWord));
  });

  return router;
}
