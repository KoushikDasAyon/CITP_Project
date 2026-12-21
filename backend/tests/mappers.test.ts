// 2-E.1  UNIT tests: logic without database or HTTP.
import { describe, expect, it } from 'vitest';
import { num, toNameDetail, toRating, toTitleDetail, toTitleListItem } from '../src/mappers/mappers';
import { buildPage, parsePaging } from '../src/utils/paging';

describe('mappers (row -> JSON representation)', () => {
  it('converts pg strings to numbers and keeps null as null', () => {
    expect(num('7.5')).toBe(7.5);
    expect(num(null)).toBeNull();
    expect(num(undefined)).toBeNull();
  });

  it('builds a self-descriptive title list item', () => {
    const dto = toTitleListItem({ tconst: 'tt1', primarytitle: 'Test', startyear: 1999, averagerating: '8.2' });
    expect(dto.url).toMatch(/\/api\/titles\/tt1$/);   // identified by URI (2-A.2)
    expect(dto.averageRating).toBe(8.2);
  });

  it('title detail: nullable columns -> null, sub-resources -> URIs', () => {
    const dto = toTitleDetail({
      tconst: 'tt1', primarytitle: 'T', startyear: null, averagerating: null, titletype: null,
      endyear: null, runtimeminutes: null, plot: null, poster: null, numvotes: null,
    });
    expect(dto.plot).toBeNull();
    expect(dto.genres).toEqual([]);                      // no genres -> empty list, never missing
    expect(dto.cast).toMatch(/\/api\/titles\/tt1\/cast$/);
  });

  it('name detail keeps nconst (the frontend needs it for TMDB)', () => {
    const dto = toNameDetail({ nconst: 'nm9', primaryname: 'A B', birthyear: '1950', deathyear: null });
    expect(dto.nconst).toBe('nm9');
    expect(dto.birthYear).toBe(1950);
  });

  it('rating dates become ISO strings', () => {
    const dto = toRating({ tconst: 'tt1', primarytitle: 'T', rating: 9, rated_at: new Date('2024-01-02T03:04:05Z') });
    expect(dto.ratedAt).toBe('2024-01-02T03:04:05.000Z');
  });
});

describe('paging (2-A.3, 2-A.4)', () => {
  it('uses the default size when none is given or when it is too large', () => {
    expect(parsePaging({}).pageSize).toBe(20);
    expect(parsePaging({ pageSize: '9999' }).pageSize).toBe(20);
    expect(parsePaging({ pageSize: '5' }).pageSize).toBe(5);
  });

  it('rejects invalid page numbers', () => {
    expect(() => parsePaging({ page: '0' })).toThrow();
    expect(() => parsePaging({ page: 'abc' })).toThrow();
  });

  it('adds prev/next links only where they exist', () => {
    const paging = parsePaging({ page: '2', pageSize: '2' });
    const rows = [1, 2, 3];                                  // 3 rows = pageSize + 1 -> a next page exists
    const page = buildPage(rows, paging, '/api/x', { q: 'a' }, (n) => n, 'http://h');
    expect(page.items).toEqual([1, 2]);
    expect(page.prev).toBe('http://h/api/x?q=a&page=1&pageSize=2');
    expect(page.next).toBe('http://h/api/x?q=a&page=3&pageSize=2');
    const last = buildPage([1], parsePaging({}), '/api/x', {}, (n) => n, 'http://h');
    expect(last.prev).toBeNull();
    expect(last.next).toBeNull();
  });
});
