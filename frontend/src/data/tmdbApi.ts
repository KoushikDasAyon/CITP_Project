// Pictures of persons from The Movie Database (task 3-D.2).
// Step 1: ask TMDB for the person that belongs to the IMDb id (nconst):
//         GET /find/{nconst}?external_source=imdb_id  ->  person_results[0] (id and profile_path)
// Step 2: normally profile_path is already there. If not, ask for the pictures of that TMDB id.
// Answers are remembered, so a person is looked up only once per visit.
import { config } from '../config';

interface FindResponse { person_results?: { id: number; profile_path: string | null }[] }
interface ImagesResponse { profiles?: { file_path: string }[] }

const cache = new Map<string, Promise<string | null>>();

async function getJson<T>(path: string): Promise<T> {
  const separator = path.includes('?') ? '&' : '?';
  const response = await fetch(`${config.tmdbApi}${path}${separator}api_key=${config.tmdbKey}`);
  if (!response.ok) throw new Error(`TMDB answered ${response.status}`);
  return (await response.json()) as T;
}

async function lookup(nconst: string): Promise<string | null> {
  const found = await getJson<FindResponse>(`/find/${nconst}?external_source=imdb_id`);
  const person = found.person_results?.[0];
  if (!person) return null;
  let path = person.profile_path;
  if (!path) {
    const images = await getJson<ImagesResponse>(`/person/${person.id}/images`);
    path = images.profiles?.[0]?.file_path ?? null;
  }
  return path ? `${config.tmdbImages}${path}` : null;
}

/** Returns the picture URL, or null if there is none (or no TMDB key / TMDB not reachable). */
export function getPersonPhotoUrl(nconst: string): Promise<string | null> {
  if (!config.tmdbKey) return Promise.resolve(null);
  let result = cache.get(nconst);
  if (!result) {
    result = lookup(nconst).catch(() => null); // a missing picture must never break a page
    cache.set(nconst, result);
  }
  return result;
}
