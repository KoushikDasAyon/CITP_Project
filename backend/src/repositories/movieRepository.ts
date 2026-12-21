// Data access for the READ-ONLY movie data and the DB search functions from Subproject 1.
// Rules: only SQL lives here; every client value is a $n parameter (never concatenated).
// The Subproject-1 functions return ALL matches, so we page OUTSIDE them with LIMIT/OFFSET.
import type { Queryable } from '../db/pool';
import { F, T } from './schema';
import type {
  CastRow, CoPlayerRow, NameRow, NameSummaryRow, TitleListRow, TitleRow, TitleSummaryRow, WordRow,
} from '../mappers/mappers';
import { escapeLike } from '../utils/validate';

const FN_MAX = 100; // helper functions with a p_limit are asked for at most 100 rows

export function createMovieRepository(db: Queryable) {
  return {
    async listTitles(limit: number, offset: number): Promise<TitleListRow[]> {
      const r = await db.query<TitleListRow>(
        `SELECT tconst, primarytitle, startyear, averagerating
           FROM ${T.title} ORDER BY tconst LIMIT $1 OFFSET $2`,
        [limit, offset],
      );
      return r.rows;
    },

    async getTitle(tconst: string): Promise<TitleRow | undefined> {
      const r = await db.query<TitleRow>(
        `SELECT t.tconst, t.titletype, t.primarytitle, t.startyear, t.endyear,
                t.runtimeminutes, t.plot, t.poster, t.averagerating, t.numvotes,
                (SELECT array_agg(g.genrename ORDER BY g.genrename)
                   FROM ${T.titleGenre} tg JOIN ${T.genre} g ON g.genreid = tg.genreid
                  WHERE tg.tconst = t.tconst) AS genres
           FROM ${T.title} t WHERE t.tconst = $1`,
        [tconst],
      );
      return r.rows[0];
    },

    async getCast(tconst: string, limit: number, offset: number): Promise<CastRow[]> {
      const r = await db.query<CastRow>(
        `SELECT p.nconst, p.primaryname, tp.category, tp.characters
           FROM ${T.titlePerson} tp JOIN ${T.person} p ON p.nconst = tp.nconst
          WHERE tp.tconst = $1 ORDER BY tp.ordering LIMIT $2 OFFSET $3`,
        [tconst, limit, offset],
      );
      return r.rows;
    },

    async getSimilar(tconst: string, limit: number, offset: number): Promise<TitleSummaryRow[]> {
      const r = await db.query<TitleSummaryRow>(
        `SELECT tconst, primarytitle FROM ${F.similar}($1, ${FN_MAX}) LIMIT $2 OFFSET $3`,
        [tconst, limit, offset],
      );
      return r.rows;
    },

    // ---- searches: the DB function also writes the search history (side effect) ----
    async searchTitles(userId: number, text: string, limit: number, offset: number): Promise<TitleSummaryRow[]> {
      const r = await db.query<TitleSummaryRow>(
        `SELECT tconst, primarytitle FROM ${F.stringSearch}($1, $2) LIMIT $3 OFFSET $4`,
        [text, userId, limit, offset],
      );
      return r.rows;
    },

    async structuredSearch(
      userId: number, title: string, plot: string, characters: string, person: string,
      limit: number, offset: number,
    ): Promise<TitleSummaryRow[]> {
      const r = await db.query<TitleSummaryRow>(
        `SELECT tconst, primarytitle FROM ${F.structuredSearch}($1, $2, $3, $4, $5) LIMIT $6 OFFSET $7`,
        [title, plot, characters, person, userId, limit, offset],
      );
      return r.rows;
    },

    async keywordSearch(
      mode: 'exact' | 'best' | 'weighted', userId: number, keywords: string[],
      limit: number, offset: number,
    ): Promise<TitleSummaryRow[]> {
      let sql: string;
      if (mode === 'exact') {
        sql = `SELECT tconst, primarytitle FROM ${F.exactMatch}($1::text[], $2) LIMIT $3 OFFSET $4`;
      } else if (mode === 'best') {
        sql = `SELECT tconst, primarytitle FROM ${F.bestMatch}($1::text[], $2)
                ORDER BY rank DESC, tconst LIMIT $3 OFFSET $4`;
      } else {
        sql = `SELECT tconst, primarytitle FROM ${F.weightedMatch}($1::text[], $2, ${FN_MAX})
                ORDER BY score DESC, tconst LIMIT $3 OFFSET $4`;
      }
      const r = await db.query<TitleSummaryRow>(sql, [keywords, userId, limit, offset]);
      return r.rows;
    },

    // ---- names ----
    async listNames(search: string | null, limit: number, offset: number): Promise<NameSummaryRow[]> {
      const pattern = search === null ? '%' : `%${escapeLike(search)}%`;
      const r = await db.query<NameSummaryRow>(
        `SELECT nconst, primaryname FROM ${T.person}
          WHERE primaryname ILIKE $1 ORDER BY primaryname, nconst LIMIT $2 OFFSET $3`,
        [pattern, limit, offset],
      );
      return r.rows;
    },

    async getName(nconst: string): Promise<NameRow | undefined> {
      const r = await db.query<NameRow>(
        `SELECT nconst, primaryname, birthyear, deathyear FROM ${T.person} WHERE nconst = $1`,
        [nconst],
      );
      return r.rows[0];
    },

    async getCoplayers(actorName: string, limit: number, offset: number): Promise<CoPlayerRow[]> {
      const r = await db.query<CoPlayerRow>(
        `SELECT nconst, primaryname, frequency FROM ${F.coplayers}($1, ${FN_MAX}) LIMIT $2 OFFSET $3`,
        [actorName, limit, offset],
      );
      return r.rows;
    },

    async getPersonWords(actorName: string, limit: number, offset: number): Promise<WordRow[]> {
      const r = await db.query<WordRow>(
        `SELECT word, frequency FROM ${F.personWords}($1, ${FN_MAX}) LIMIT $2 OFFSET $3`,
        [actorName, limit, offset],
      );
      return r.rows;
    },
  };
}
export type MovieRepository = ReturnType<typeof createMovieRepository>;
