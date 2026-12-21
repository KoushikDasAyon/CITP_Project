// Helper functions for showing data (task 3-C.2). Pure functions: easy to test, no React.

export function formatYears(start: number | null, end: number | null): string {
  if (start === null) return '';
  return end !== null && end !== start ? `${start}-${end}` : String(start);
}

export function formatRuntime(minutes: number | null): string {
  if (minutes === null) return '';
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest === 0 ? `${Math.floor(minutes / 60)} h` : `${Math.floor(minutes / 60)} h ${rest} min`;
}

export function formatRating(average: number | null): string {
  return average === null ? '' : average.toFixed(1);
}

export function formatVotes(votes: number | null): string {
  if (votes === null || votes === 0) return 'no votes yet';
  return `${votes.toLocaleString('en-US')} ${votes === 1 ? 'vote' : 'votes'}`;
}

export function formatLifeSpan(birth: number | null, death: number | null): string {
  if (birth === null && death === null) return '';
  if (death === null) return `${birth} -`;
  return `${birth ?? '?'} - ${death}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

/** IMDb stores characters like ["Bruce Wayne"]; show just the names. */
export function cleanCharacters(characters: string | null): string {
  return (characters ?? '').replace(/[\[\]"]/g, '').replace(/,/g, ', ').trim();
}

export function formatRole(category: string | null, characters: string | null): string {
  const names = cleanCharacters(characters);
  const kind = category ?? '';
  if (kind && names) return `${kind} as ${names}`;
  return kind || names;
}

/** "http://host/api/users/me/search-history/17" -> 17 */
export function idFromUrl(url: string): number {
  return Number(url.split('/').pop());
}

const SEARCH_KINDS: Record<string, string> = {
  string_search: 'Text search',
  structured_string_search: 'Structured search',
  exact_match: 'Keywords (exact)',
  best_match: 'Keywords (best)',
  weighted_match: 'Keywords (weighted)',
  find_names: 'Name search',
};
export function searchKindText(type: string): string {
  return SEARCH_KINDS[type] ?? type;
}
