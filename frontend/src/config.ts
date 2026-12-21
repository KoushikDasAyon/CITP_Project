// Settings of the frontend. Values come from the .env file (see .env.example).
export const config = {
  apiUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000/api',
  tmdbKey: (import.meta.env.VITE_TMDB_API_KEY as string | undefined) ?? '',
  tmdbApi: 'https://api.themoviedb.org/3',
  tmdbImages: 'https://image.tmdb.org/t/p/w185',
  listPageSize: 12,   // titles / persons per page in lists
  subPageSize: 6,     // cast, similar titles, co-players per page on detail pages
  wordsPageSize: 20,
};
