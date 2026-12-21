// Anti-corruption layer: converts the DTOs of the backend into the internal models.
import type {
  BookmarkDto, CastMemberDto, CoPlayerDto, NameDetailDto, NameSummaryDto, Page as PageDto,
  RatingDto, SearchHistoryDto, TitleDetailDto, TitleListItemDto, TitleSummaryDto, UserDto, WordDto,
} from '@contract/dto';
import {
  formatDateTime, formatLifeSpan, formatRating, formatRole, formatRuntime, formatVotes, formatYears,
  idFromUrl, searchKindText,
} from './format';
import type {
  Bookmark, CastEntry, CoPlayer, HistoryEntry, MyRating, Paged, PersonDetails, PersonSummary,
  TitleDetails, TitleSummary, User, WordCount,
} from './models';

export function toPaged<D, M>(dto: PageDto<D>, map: (d: D) => M): Paged<M> {
  return {
    items: dto.items.map(map),
    page: dto.page,
    pageSize: dto.pageSize,
    hasPrev: dto.prev !== null,
    hasNext: dto.next !== null,
  };
}

export const toTitleSummary = (d: TitleSummaryDto | TitleListItemDto): TitleSummary => ({
  id: d.tconst,
  title: d.title,
  yearText: 'startYear' in d ? formatYears(d.startYear, null) : '',
  ratingText: 'averageRating' in d ? formatRating(d.averageRating) : '',
});

export const toTitleDetails = (d: TitleDetailDto): TitleDetails => ({
  id: d.tconst,
  title: d.title,
  yearText: formatYears(d.startYear, d.endYear),
  ratingText: formatRating(d.averageRating),
  typeText: d.type ?? '',
  runtimeText: formatRuntime(d.runtimeMinutes),
  genres: d.genres ?? [],
  plot: d.plot ?? '',
  posterUrl: d.poster,
  rated: d.averageRating !== null,
  votesText: formatVotes(d.numVotes),
});

export const toPersonSummary = (d: NameSummaryDto): PersonSummary => ({ id: d.nconst, name: d.name });

export const toPersonDetails = (d: NameDetailDto): PersonDetails => ({
  id: d.nconst,
  name: d.name,
  lifeSpan: formatLifeSpan(d.birthYear, d.deathYear),
});

export const toCastEntry = (d: CastMemberDto): CastEntry => ({
  person: toPersonSummary(d.person),
  role: formatRole(d.category, d.characters),
});

export const toCoPlayer = (d: CoPlayerDto): CoPlayer => ({
  person: toPersonSummary(d.person),
  sharedTitles: d.frequency,
});

export const toWordCount = (d: WordDto): WordCount => ({ word: d.word, count: d.frequency });

export const toUser = (d: UserDto): User => ({ username: d.username, email: d.email });

export const toBookmark = <D, M>(d: BookmarkDto<D>, map: (t: D) => M): Bookmark<M> => ({
  item: map(d.target),
  note: d.note ?? '',
  savedText: formatDateTime(d.createdAt),
});

export const toMyRating = (d: RatingDto): MyRating => ({
  title: toTitleSummary(d.title),
  value: d.rating,
  dateText: formatDateTime(d.ratedAt),
});

export const toHistoryEntry = (d: SearchHistoryDto): HistoryEntry => ({
  id: idFromUrl(d.url),
  kindText: searchKindText(d.searchType),
  text: d.searchText,
  whenText: formatDateTime(d.searchedAt),
  rerunPath: d.searchType === 'string_search' ? `/search?mode=text&q=${encodeURIComponent(d.searchText)}` : null,
});
