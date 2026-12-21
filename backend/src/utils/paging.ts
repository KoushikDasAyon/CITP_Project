// Paging (requirement 2-A.3). Never returns more than maxPageSize rows.
import type { Request } from 'express';
import { config } from '../config';
import { badRequest } from './errors';
import type { Page } from '../dto';

export interface Paging {
  page: number;
  pageSize: number;
  limit: number;  // pageSize + 1: one extra row tells us whether a next page exists
  offset: number;
}

function positiveInt(v: unknown, field: string, fallback: number): number {
  if (v === undefined) return fallback;
  const n = Number(v);
  if (typeof v !== 'string' || !Number.isSafeInteger(n) || n < 1) {
    throw badRequest(`${field} must be a positive integer`);
  }
  return n;
}

export function parsePaging(query: Record<string, unknown>): Paging {
  const page = positiveInt(query.page, 'page', 1);
  let pageSize = positiveInt(query.pageSize, 'pageSize', config.defaultPageSize);
  if (pageSize > config.maxPageSize) pageSize = config.defaultPageSize; // too big -> default
  return { page, pageSize, limit: pageSize + 1, offset: (page - 1) * pageSize };
}

/** Pure function: builds the page object with prev/next links. */
export function buildPage<R, T>(
  rows: R[],
  paging: Paging,
  basePath: string,                        // e.g. "/api/titles"
  extraQuery: Record<string, string>,      // other query params to keep (e.g. q)
  map: (row: R) => T,
  publicUrl: string = config.publicUrl,
): Page<T> {
  const link = (page: number) => {
    const q = new URLSearchParams(extraQuery);
    q.set('page', String(page));
    q.set('pageSize', String(paging.pageSize));
    return `${publicUrl}${basePath}?${q.toString()}`;
  };
  const hasNext = rows.length > paging.pageSize;
  return {
    items: rows.slice(0, paging.pageSize).map(map),
    page: paging.page,
    pageSize: paging.pageSize,
    prev: paging.page > 1 ? link(paging.page - 1) : null,
    next: hasNext ? link(paging.page + 1) : null,
  };
}

/** Express glue: reads the path and query string from the request. */
export function pageOf<R, T>(req: Request, rows: R[], paging: Paging, map: (row: R) => T): Page<T> {
  const extra: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.query)) {
    if (typeof v === 'string' && k !== 'page' && k !== 'pageSize') extra[k] = v;
  }
  return buildPage(rows, paging, req.baseUrl + req.path, extra, map);
}
