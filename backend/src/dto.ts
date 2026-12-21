// DTOs = the JSON "contract" of the API (requirement 2-B.2).
// This file imports nothing, so Subproject 3 (frontend) can copy/share it.

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  prev: string | null; // URI of previous page, null if none
  next: string | null; // URI of next page, null if none
}

export interface ErrorBody {
  error: { status: number; code: string; message: string; details?: unknown };
}

export interface UserDto { url: string; username: string; email: string }
export interface LoginDto { token: string; user: UserDto }

export interface TitleSummaryDto { url: string; tconst: string; title: string }
export interface TitleListItemDto extends TitleSummaryDto {
  startYear: number | null;
  averageRating: number | null;
}
export interface TitleDetailDto extends TitleSummaryDto {
  type: string | null;
  startYear: number | null;
  endYear: number | null;
  runtimeMinutes: number | null;
  plot: string | null;
  poster: string | null;
  averageRating: number | null;
  numVotes: number | null;
  genres: string[];   // names of the genres, [] if none (added in Subproject 3)
  cast: string;    // URI of the sub-resource
  similar: string; // URI of the sub-resource
}

export interface NameSummaryDto { url: string; nconst: string; name: string }
export interface NameDetailDto extends NameSummaryDto {
  birthYear: number | null;
  deathYear: number | null;
  coplayers: string; // URI
  words: string;     // URI
}
export interface CastMemberDto { person: NameSummaryDto; category: string | null; characters: string | null }
export interface CoPlayerDto { person: NameSummaryDto; frequency: number }
export interface WordDto { word: string; frequency: number }

export interface BookmarkDto<T> { url: string; target: T; note: string | null; createdAt: string }
export interface SearchHistoryDto { url: string; searchType: string; searchText: string; searchedAt: string }
export interface RatingDto { url: string; title: TitleSummaryDto; rating: number; ratedAt: string }
