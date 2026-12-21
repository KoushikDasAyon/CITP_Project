// The ONLY place with table and function names from Subproject 1 (your B2/C2/D1/D2 scripts).
// These are fixed constants written by us - never client input - so using them in SQL text is safe.

export const T = {
  title: 'title',
  genre: 'genre',
  titleGenre: 'title_genre',
  person: 'person',
  titlePerson: 'title_person',
  appUser: 'app_user',
  titleBookmark: 'title_bookmark',
  personBookmark: 'person_bookmark',
  searchHistory: 'search_history',
  userRating: 'user_rating',
} as const;

export const F = {
  stringSearch: 'string_search',                 // (text, userid)
  structuredSearch: 'structured_string_search',  // (title, plot, characters, person, userid)
  exactMatch: 'exact_match',                     // (text[], userid)
  bestMatch: 'best_match',                       // (text[], userid)   -> also returns rank
  weightedMatch: 'weighted_match',               // (text[], userid, limit) -> also returns score
  rate: 'rate',                                  // (userid, tconst, rating)
  removeRating: 'remove_rating',                 // (userid, tconst) -> boolean
  coplayers: 'co_players',                       // (name, limit)
  similar: 'similar_titles',                     // (tconst, limit)
  personWords: 'person_words',                   // (name, limit)
  registerUser: 'register_user',                 // (username, email, password_hash) -> userid
  deleteUser: 'delete_user',                     // PROCEDURE (userid) - use with CALL
  addTitleBookmark: 'add_title_bookmark',        // PROCEDURE (userid, tconst, note)
  addPersonBookmark: 'add_person_bookmark',      // PROCEDURE (userid, nconst, note)
} as const;
