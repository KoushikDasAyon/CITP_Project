// Data access layer: one function for each operation of the backend (Subproject 2, Table 2).
// Functions return the DTO types of the backend contract - exactly what the JSON contains.
// Nothing here knows about React or about the internal models of the frontend.
import type {
  BookmarkDto, LoginDto, NameDetailDto, NameSummaryDto, CastMemberDto, CoPlayerDto, Page,
  RatingDto, SearchHistoryDto, TitleDetailDto, TitleListItemDto, TitleSummaryDto, UserDto, WordDto,
} from '@contract/dto';
import { ApiError, request } from './http';

export type BookmarkKind = 'titles' | 'names';
export type KeywordMode = 'exact' | 'best' | 'weighted';
export interface StructuredQuery { title?: string; plot?: string; characters?: string; person?: string }

const paging = (page: number, pageSize: number) => ({ page, pageSize });

/** Runs a request and returns null instead of throwing when the backend answers 404. */
async function orNull<T>(call: Promise<T>): Promise<T | null> {
  try { return await call; } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export const backendApi = {
  // ---------- titles and persons (public) ----------
  listTitles: (page: number, size: number) =>
    request<Page<TitleListItemDto>>('/titles', { query: paging(page, size) }),
  getTitle: (tconst: string) => request<TitleDetailDto>(`/titles/${tconst}`),
  getCast: (tconst: string, page: number, size: number) =>
    request<Page<CastMemberDto>>(`/titles/${tconst}/cast`, { query: paging(page, size) }),
  getSimilar: (tconst: string, page: number, size: number) =>
    request<Page<TitleSummaryDto>>(`/titles/${tconst}/similar`, { query: paging(page, size) }),

  listNames: (q: string, page: number, size: number) =>
    request<Page<NameSummaryDto>>('/names', { query: { q, ...paging(page, size) } }),
  getName: (nconst: string) => request<NameDetailDto>(`/names/${nconst}`),
  getCoPlayers: (nconst: string, page: number, size: number) =>
    request<Page<CoPlayerDto>>(`/names/${nconst}/coplayers`, { query: paging(page, size) }),
  getWords: (nconst: string, page: number, size: number) =>
    request<Page<WordDto>>(`/names/${nconst}/words`, { query: paging(page, size) }),

  // ---------- searches (login needed) ----------
  searchText: (q: string, page: number, size: number) =>
    request<Page<TitleSummaryDto>>('/search/titles', { query: { q, ...paging(page, size) } }),
  searchStructured: (fields: StructuredQuery, page: number, size: number) =>
    request<Page<TitleSummaryDto>>('/search/structured', { query: { ...fields, ...paging(page, size) } }),
  searchKeywords: (q: string, mode: KeywordMode, page: number, size: number) =>
    request<Page<TitleSummaryDto>>('/search/keywords', { query: { q, mode, ...paging(page, size) } }),

  // ---------- account ----------
  register: (username: string, email: string, password: string) =>
    request<UserDto>('/users', { method: 'POST', body: { username, email, password } }),
  login: (username: string, password: string) =>
    request<LoginDto>('/auth/login', { method: 'POST', body: { username, password } }),
  getMe: () => request<UserDto>('/users/me'),
  updateEmail: (email: string) => request<UserDto>('/users/me', { method: 'PUT', body: { email } }),
  deleteMe: () => request<void>('/users/me', { method: 'DELETE' }),

  // ---------- bookmarks (kind = 'titles' or 'names') ----------
  listBookmarks: <T>(kind: BookmarkKind, page: number, size: number) =>
    request<Page<BookmarkDto<T>>>(`/users/me/bookmarks/${kind}`, { query: paging(page, size) }),
  getBookmark: <T>(kind: BookmarkKind, id: string) =>
    orNull(request<BookmarkDto<T>>(`/users/me/bookmarks/${kind}/${id}`)),
  saveBookmark: <T>(kind: BookmarkKind, id: string, note: string) =>
    request<BookmarkDto<T>>(`/users/me/bookmarks/${kind}/${id}`, { method: 'PUT', body: note ? { note } : {} }),
  deleteBookmark: (kind: BookmarkKind, id: string) =>
    request<void>(`/users/me/bookmarks/${kind}/${id}`, { method: 'DELETE' }),

  // ---------- ratings ----------
  listRatings: (page: number, size: number) =>
    request<Page<RatingDto>>('/users/me/ratings', { query: paging(page, size) }),
  getRating: (tconst: string) => orNull(request<RatingDto>(`/users/me/ratings/${tconst}`)),
  saveRating: (tconst: string, rating: number) =>
    request<RatingDto>(`/users/me/ratings/${tconst}`, { method: 'PUT', body: { rating } }),
  deleteRating: (tconst: string) => request<void>(`/users/me/ratings/${tconst}`, { method: 'DELETE' }),

  // ---------- search history ----------
  listHistory: (page: number, size: number) =>
    request<Page<SearchHistoryDto>>('/users/me/search-history', { query: paging(page, size) }),
  deleteHistoryItem: (id: number) => request<void>(`/users/me/search-history/${id}`, { method: 'DELETE' }),
  clearHistory: () => request<void>('/users/me/search-history', { method: 'DELETE' }),
};
