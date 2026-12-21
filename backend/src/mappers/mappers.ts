// Mapping: database row -> API representation (requirement 2-C.4).
// Pure functions (no database, no Express) so they are easy to unit test.
//  - column names are lower case in rows, camelCase in JSON
//  - nullable columns become `null` in JSON (never "missing")
//  - pg returns numeric/bigint as STRINGS, so num() converts them to numbers
//  - joined data becomes a nested object (e.g. cast member -> person)
import type {
  BookmarkDto, CastMemberDto, CoPlayerDto, NameDetailDto, NameSummaryDto, RatingDto,
  SearchHistoryDto, TitleDetailDto, TitleListItemDto, TitleSummaryDto, UserDto, WordDto,
} from '../dto';
import {
  historyUrl, meUrl, nameBookmarkUrl, nameUrl, ratingUrl, titleBookmarkUrl, titleUrl,
} from '../utils/urls';

type Numeric = number | string | null | undefined;
export const num = (v: Numeric): number | null => (v === null || v === undefined ? null : Number(v));
const iso = (d: Date | string): string => (d instanceof Date ? d.toISOString() : String(d));

// ---- row shapes (what the SQL in the repositories returns) ----
export interface TitleSummaryRow { tconst: string; primarytitle: string }
export interface TitleListRow extends TitleSummaryRow { startyear: Numeric; averagerating: Numeric }
export interface TitleRow extends TitleListRow {
  titletype: string | null; endyear: Numeric; runtimeminutes: Numeric;
  plot: string | null; poster: string | null; numvotes: Numeric;
  genres?: string[] | null;  // added in Subproject 3 (title page shows genres)
}
export interface NameSummaryRow { nconst: string; primaryname: string }
export interface NameRow extends NameSummaryRow { birthyear: Numeric; deathyear: Numeric }
export interface CastRow extends NameSummaryRow { category: string | null; characters: string | null }
export interface CoPlayerRow extends NameSummaryRow { frequency: Numeric }
export interface WordRow { word: string; frequency: Numeric }
export interface UserRow { userid: number; username: string; email: string }
export interface BookmarkRow { item_id: string; label: string; note: string | null; created_at: Date | string }
export interface HistoryRow { searchid: number; search_type: string; search_text: string; searched_at: Date | string }
export interface RatingRow { tconst: string; primarytitle: string; rating: number; rated_at: Date | string }

// ---- mappers ----
export const toTitleSummary = (r: TitleSummaryRow): TitleSummaryDto => ({
  url: titleUrl(r.tconst), tconst: r.tconst, title: r.primarytitle,
});

export const toTitleListItem = (r: TitleListRow): TitleListItemDto => ({
  ...toTitleSummary(r), startYear: num(r.startyear), averageRating: num(r.averagerating),
});

export const toTitleDetail = (r: TitleRow): TitleDetailDto => ({
  ...toTitleSummary(r),
  type: r.titletype ?? null,
  startYear: num(r.startyear),
  endYear: num(r.endyear),
  runtimeMinutes: num(r.runtimeminutes),
  plot: r.plot ?? null,
  poster: r.poster ?? null,
  averageRating: num(r.averagerating),
  numVotes: num(r.numvotes),
  genres: r.genres ?? [],
  cast: `${titleUrl(r.tconst)}/cast`,
  similar: `${titleUrl(r.tconst)}/similar`,
});

export const toNameSummary = (r: NameSummaryRow): NameSummaryDto => ({
  url: nameUrl(r.nconst), nconst: r.nconst, name: r.primaryname,
});

export const toNameDetail = (r: NameRow): NameDetailDto => ({
  ...toNameSummary(r),
  birthYear: num(r.birthyear),
  deathYear: num(r.deathyear),
  coplayers: `${nameUrl(r.nconst)}/coplayers`,
  words: `${nameUrl(r.nconst)}/words`,
});

export const toCastMember = (r: CastRow): CastMemberDto => ({
  person: toNameSummary(r), category: r.category ?? null, characters: r.characters ?? null,
});

export const toCoPlayer = (r: CoPlayerRow): CoPlayerDto => ({
  person: toNameSummary(r), frequency: Number(r.frequency),
});

export const toWord = (r: WordRow): WordDto => ({ word: r.word, frequency: Number(r.frequency) });

export const toUser = (r: UserRow): UserDto => ({ url: meUrl(), username: r.username, email: r.email });

export const toTitleBookmark = (r: BookmarkRow): BookmarkDto<TitleSummaryDto> => ({
  url: titleBookmarkUrl(r.item_id),
  target: toTitleSummary({ tconst: r.item_id, primarytitle: r.label }),
  note: r.note ?? null,
  createdAt: iso(r.created_at),
});

export const toNameBookmark = (r: BookmarkRow): BookmarkDto<NameSummaryDto> => ({
  url: nameBookmarkUrl(r.item_id),
  target: toNameSummary({ nconst: r.item_id, primaryname: r.label }),
  note: r.note ?? null,
  createdAt: iso(r.created_at),
});

export const toHistory = (r: HistoryRow): SearchHistoryDto => ({
  url: historyUrl(r.searchid), searchType: r.search_type, searchText: r.search_text, searchedAt: iso(r.searched_at),
});

export const toRating = (r: RatingRow): RatingDto => ({
  url: ratingUrl(r.tconst),
  title: toTitleSummary(r),
  rating: Number(r.rating),
  ratedAt: iso(r.rated_at),
});
