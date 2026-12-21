// Data access for the FRAMEWORK model (users, bookmarks, search history, ratings).
// Takes a Queryable, so the same code works on the pool OR inside a transaction.
// Where Subproject 1 already has a function/procedure for a rule, we CALL it.
import type { Queryable } from '../db/pool';
import { F, T } from './schema';
import type { BookmarkRow, HistoryRow, RatingRow, UserRow } from '../mappers/mappers';

export type UserWithHash = UserRow & { password_hash: string };

// Titles and persons are bookmarked the same way, only table/columns/procedure differ.
// (fixed constants, not client input)
const BOOKMARK = {
  title: { table: T.titleBookmark, key: 'tconst', target: T.title, label: 'primarytitle', add: F.addTitleBookmark },
  name: { table: T.personBookmark, key: 'nconst', target: T.person, label: 'primaryname', add: F.addPersonBookmark },
} as const;
export type BookmarkKind = keyof typeof BOOKMARK;

export function createFrameworkRepository(db: Queryable) {
  return {
    // ---------- users ----------
    /** register_user() checks the input and raises 23505 for a duplicate username/email. */
    async createUser(username: string, email: string, passwordHash: string): Promise<UserRow> {
      const r = await db.query<{ userid: number }>(
        `SELECT ${F.registerUser}($1, $2, $3) AS userid`, [username, email, passwordHash]);
      return { userid: r.rows[0].userid, username, email };
    },

    async findUserByUsername(username: string): Promise<UserWithHash | undefined> {
      const r = await db.query<UserWithHash>(
        `SELECT userid, username, email, password_hash FROM ${T.appUser} WHERE username = $1`,
        [username],
      );
      return r.rows[0];
    },

    async findUserById(userId: number): Promise<UserRow | undefined> {
      const r = await db.query<UserRow>(
        `SELECT userid, username, email FROM ${T.appUser} WHERE userid = $1`, [userId]);
      return r.rows[0];
    },

    async updateEmail(userId: number, email: string): Promise<UserRow | undefined> {
      const r = await db.query<UserRow>(
        `UPDATE ${T.appUser} SET email = $2 WHERE userid = $1 RETURNING userid, username, email`,
        [userId, email]);
      return r.rows[0];
    },

    /** delete_user() first withdraws the user's ratings (title averages stay correct), then deletes. */
    async deleteUser(userId: number): Promise<void> {
      await db.query(`CALL ${F.deleteUser}($1)`, [userId]);
    },

    // ---------- bookmarks ----------
    async listBookmarks(kind: BookmarkKind, userId: number, limit: number, offset: number): Promise<BookmarkRow[]> {
      const b = BOOKMARK[kind];
      const r = await db.query<BookmarkRow>(
        `SELECT b.${b.key} AS item_id, x.${b.label} AS label, b.note, b.bookmarked_at AS created_at
           FROM ${b.table} b JOIN ${b.target} x ON x.${b.key} = b.${b.key}
          WHERE b.userid = $1 ORDER BY b.bookmarked_at DESC, b.${b.key} LIMIT $2 OFFSET $3`,
        [userId, limit, offset],
      );
      return r.rows;
    },

    async getBookmark(kind: BookmarkKind, userId: number, itemId: string): Promise<BookmarkRow | undefined> {
      const b = BOOKMARK[kind];
      const r = await db.query<BookmarkRow>(
        `SELECT b.${b.key} AS item_id, x.${b.label} AS label, b.note, b.bookmarked_at AS created_at
           FROM ${b.table} b JOIN ${b.target} x ON x.${b.key} = b.${b.key}
          WHERE b.userid = $1 AND b.${b.key} = $2`,
        [userId, itemId],
      );
      return r.rows[0];
    },

    /** Create a bookmark or change its note. (The procedure keeps the old note if note is NULL.) */
    async saveBookmark(kind: BookmarkKind, userId: number, itemId: string, note: string | null): Promise<void> {
      const b = BOOKMARK[kind];
      await db.query(`CALL ${b.add}($1, $2, $3)`, [userId, itemId, note]);
    },

    async deleteBookmark(kind: BookmarkKind, userId: number, itemId: string): Promise<boolean> {
      const b = BOOKMARK[kind];
      const r = await db.query(`DELETE FROM ${b.table} WHERE userid = $1 AND ${b.key} = $2`, [userId, itemId]);
      return (r.rowCount ?? 0) > 0;
    },

    // ---------- search history ----------
    async listHistory(userId: number, limit: number, offset: number): Promise<HistoryRow[]> {
      const r = await db.query<HistoryRow>(
        `SELECT searchid, search_type, search_text, searched_at FROM ${T.searchHistory}
          WHERE userid = $1 ORDER BY searched_at DESC, searchid DESC LIMIT $2 OFFSET $3`,
        [userId, limit, offset],
      );
      return r.rows;
    },

    async deleteHistoryItem(userId: number, searchId: number): Promise<boolean> {
      const r = await db.query(
        `DELETE FROM ${T.searchHistory} WHERE userid = $1 AND searchid = $2`, [userId, searchId]);
      return (r.rowCount ?? 0) > 0;
    },

    async clearHistory(userId: number): Promise<void> {
      await db.query(`DELETE FROM ${T.searchHistory} WHERE userid = $1`, [userId]);
    },

    // ---------- ratings ----------
    async listRatings(userId: number, limit: number, offset: number): Promise<RatingRow[]> {
      const r = await db.query<RatingRow>(
        `SELECT h.tconst, t.primarytitle, h.rating, h.rated_at
           FROM ${T.userRating} h JOIN ${T.title} t ON t.tconst = h.tconst
          WHERE h.userid = $1 ORDER BY h.rated_at DESC, h.tconst LIMIT $2 OFFSET $3`,
        [userId, limit, offset],
      );
      return r.rows;
    },

    async getRating(userId: number, tconst: string): Promise<RatingRow | undefined> {
      const r = await db.query<RatingRow>(
        `SELECT h.tconst, t.primarytitle, h.rating, h.rated_at
           FROM ${T.userRating} h JOIN ${T.title} t ON t.tconst = h.tconst
          WHERE h.userid = $1 AND h.tconst = $2`,
        [userId, tconst],
      );
      return r.rows[0];
    },

    /** rate() updates the title average AND the rating history; a repeated rating replaces the old one. */
    async rate(userId: number, tconst: string, rating: number): Promise<void> {
      await db.query(`SELECT ${F.rate}($1, $2, $3)`, [userId, tconst, rating]);
    },

    /** remove_rating() withdraws the vote from the title average. Returns false if there was none. */
    async removeRating(userId: number, tconst: string): Promise<boolean> {
      const r = await db.query<{ removed: boolean }>(
        `SELECT ${F.removeRating}($1, $2) AS removed`, [userId, tconst]);
      return r.rows[0].removed;
    },
  };
}
export type FrameworkRepository = ReturnType<typeof createFrameworkRepository>;
