// Business logic layer: DTO (backend JSON) -> internal model.
import { describe, expect, it } from 'vitest';
import type { Page, TitleDetailDto, TitleListItemDto } from '@contract/dto';
import { toHistoryEntry, toPaged, toTitleDetails, toTitleSummary } from '../src/logic/mappers';

describe('mappers', () => {
  it('title list item -> summary with year and rating text', () => {
    const dto: TitleListItemDto = { url: 'u', tconst: 'tt1', title: 'Heat', startYear: 1995, averageRating: 8.25 };
    expect(toTitleSummary(dto)).toEqual({ id: 'tt1', title: 'Heat', yearText: '1995', ratingText: '8.3' });
  });

  it('plain title summary has no year or rating text', () => {
    expect(toTitleSummary({ url: 'u', tconst: 'tt2', title: 'X' })).toMatchObject({ yearText: '', ratingText: '' });
  });

  it('title detail: null values become empty text, genres are kept', () => {
    const dto: TitleDetailDto = {
      url: 'u', tconst: 'tt3', title: 'Y', type: null, startYear: null, endYear: null, runtimeMinutes: 95,
      plot: null, poster: null, averageRating: null, numVotes: null, genres: ['Drama'], cast: 'c', similar: 's',
    };
    const m = toTitleDetails(dto);
    expect(m.plot).toBe('');
    expect(m.rated).toBe(false);
    expect(m.runtimeText).toBe('1 h 35 min');
    expect(m.genres).toEqual(['Drama']);
  });

  it('page: prev/next links become booleans', () => {
    const page: Page<number> = { items: [1, 2], page: 2, pageSize: 2, prev: 'http://x?page=1', next: null };
    expect(toPaged(page, (n) => n * 2)).toEqual({ items: [2, 4], page: 2, pageSize: 2, hasPrev: true, hasNext: false });
  });

  it('history entry: text searches can be repeated, others not', () => {
    const base = { url: 'http://h/api/users/me/search-history/5', searchText: 'love war', searchedAt: '2026-01-01T10:00:00Z' };
    const text = toHistoryEntry({ ...base, searchType: 'string_search' });
    expect(text.id).toBe(5);
    expect(text.rerunPath).toBe('/search?mode=text&q=love%20war');
    expect(toHistoryEntry({ ...base, searchType: 'best_match' }).rerunPath).toBeNull();
  });
});
