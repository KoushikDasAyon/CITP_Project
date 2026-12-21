// Business logic for the user: login, bookmarks, ratings and search history.
import { backendApi } from '../data/backendApi';
import { tokenStorage } from '../data/tokenStorage';
import { config } from '../config';
import {
  toBookmark, toHistoryEntry, toMyRating, toPaged, toPersonSummary, toTitleSummary, toUser,
} from './mappers';
import type {
  Bookmark, HistoryEntry, MyRating, Paged, PersonSummary, TitleSummary, User,
} from './models';
import type { NameSummaryDto, TitleSummaryDto } from '@contract/dto';

const size = config.listPageSize;

export const accountService = {
  // ---------- session ----------
  async register(username: string, email: string, password: string): Promise<void> {
    await backendApi.register(username.trim(), email.trim(), password);
  },
  async login(username: string, password: string): Promise<User> {
    const result = await backendApi.login(username.trim(), password);
    tokenStorage.set(result.token);
    return toUser(result.user);
  },
  logout(): void {
    tokenStorage.clear();
  },
  /** After a page reload: is the stored token still valid? Returns the user or null. */
  async restoreSession(): Promise<User | null> {
    if (!tokenStorage.get()) return null;
    try {
      return toUser(await backendApi.getMe());
    } catch {
      tokenStorage.clear();
      return null;
    }
  },
  async updateEmail(email: string): Promise<User> {
    return toUser(await backendApi.updateEmail(email.trim()));
  },
  async deleteAccount(): Promise<void> {
    await backendApi.deleteMe();
    tokenStorage.clear();
  },

  // ---------- bookmarks ----------
  async titleBookmarks(page: number): Promise<Paged<Bookmark<TitleSummary>>> {
    const dto = await backendApi.listBookmarks<TitleSummaryDto>('titles', page, size);
    return toPaged(dto, (b) => toBookmark(b, toTitleSummary));
  },
  async personBookmarks(page: number): Promise<Paged<Bookmark<PersonSummary>>> {
    const dto = await backendApi.listBookmarks<NameSummaryDto>('names', page, size);
    return toPaged(dto, (b) => toBookmark(b, toPersonSummary));
  },
  /** The note of a bookmark, or null if the item is not bookmarked. */
  async getBookmarkNote(kind: 'titles' | 'names', id: string): Promise<string | null> {
    const bookmark = await backendApi.getBookmark<unknown>(kind, id);
    return bookmark === null ? null : bookmark.note ?? '';
  },
  async saveBookmark(kind: 'titles' | 'names', id: string, note: string): Promise<void> {
    await backendApi.saveBookmark(kind, id, note.trim());
  },
  async removeBookmark(kind: 'titles' | 'names', id: string): Promise<void> {
    await backendApi.deleteBookmark(kind, id);
  },

  // ---------- ratings ----------
  async myRatings(page: number): Promise<Paged<MyRating>> {
    return toPaged(await backendApi.listRatings(page, size), toMyRating);
  },
  async myRatingOf(tconst: string): Promise<number | null> {
    const rating = await backendApi.getRating(tconst);
    return rating === null ? null : rating.rating;
  },
  async rate(tconst: string, value: number): Promise<void> {
    await backendApi.saveRating(tconst, value);
  },
  async removeRating(tconst: string): Promise<void> {
    await backendApi.deleteRating(tconst);
  },

  // ---------- search history ----------
  async history(page: number): Promise<Paged<HistoryEntry>> {
    return toPaged(await backendApi.listHistory(page, size), toHistoryEntry);
  },
  async deleteHistoryEntry(id: number): Promise<void> {
    await backendApi.deleteHistoryItem(id);
  },
  async clearHistory(): Promise<void> {
    await backendApi.clearHistory();
  },
};
