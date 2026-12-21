// Internal data model of the frontend (task 3-C.1).
// The pages only know these types, never the DTOs of the backend. If the backend contract changes,
// only mappers.ts has to change. Fields that are shown as text are already formatted here.

/** A page of a list. The page number is used instead of the prev/next links of the backend. */
export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface TitleSummary {
  id: string;            // tconst, used in the route /titles/:id
  title: string;
  yearText: string;      // "1994", "2001-2005" or "" if unknown
  ratingText: string;    // "8.8" or "" if not rated (only known in the browse list)
}

export interface TitleDetails extends TitleSummary {
  typeText: string;
  runtimeText: string;
  genres: string[];
  plot: string;          // "" if unknown
  posterUrl: string | null;
  rated: boolean;
  votesText: string;     // "1,234 votes"
}

export interface PersonSummary {
  id: string;            // nconst, used in the route /names/:id (also needed for the TMDB picture)
  name: string;
}

export interface PersonDetails extends PersonSummary {
  lifeSpan: string;      // "1950 - 2001", "1950 -" or ""
}

export interface CastEntry { person: PersonSummary; role: string }       // role: "actor as Hero"
export interface CoPlayer { person: PersonSummary; sharedTitles: number }
export interface WordCount { word: string; count: number }

export interface User { username: string; email: string }

export interface Bookmark<T> { item: T; note: string; savedText: string }
export interface MyRating { title: TitleSummary; value: number; dateText: string }
export interface HistoryEntry {
  id: number;
  kindText: string;      // "Text search"
  text: string;
  whenText: string;
  rerunPath: string | null; // route that repeats the search, if that is possible
}
