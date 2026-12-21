-- Run ONCE in pgAdmin (Query Tool), connected to YOUR movie database, as the postgres user.
-- Creates a role "movie_app" for the backend with ONLY the rights it needs (requirement 2-A.4).
-- You may change the password below - then use the same one in .env (DATABASE_URL).

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'movie_app') THEN
    CREATE ROLE movie_app LOGIN PASSWORD 'movie_app_pw';
  END IF;
  -- works for any database name: uses the database you are connected to
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO movie_app', current_database());
END $$;

GRANT USAGE ON SCHEMA public TO movie_app;

-- 1) Read everything (movie data, word index, ratings ...) - the search functions need this
GRANT SELECT ON ALL TABLES IN SCHEMA public TO movie_app;

-- 2) Framework tables: the backend may also change these
GRANT INSERT, UPDATE, DELETE
  ON app_user, search_history, user_rating, title_bookmark, person_bookmark TO movie_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO movie_app;

-- 3) rate() and remove_rating() update the average rating stored in title
GRANT UPDATE ON title TO movie_app;

-- 4) Your functions and procedures from Subproject 1
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO movie_app;
GRANT EXECUTE ON ALL PROCEDURES IN SCHEMA public TO movie_app;
