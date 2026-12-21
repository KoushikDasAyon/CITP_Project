-- =====================================================================
-- C2_build_framework_db.sql      (Portfolio Subproject 1, task 1-C.2)
--
-- WHAT IT DOES
--   Adds the Framework Model (users, search history, ratings,
--   bookmarks) to the database produced by B2_build_movie_db.sql.
--
-- BEFORE YOU RUN IT
--   B2_build_movie_db.sql must have been run (tables title and person
--   must exist).
--
-- REPEATABLE?  Yes. Step 0 drops the framework tables first.
--   WARNING: re-running deletes all users, history, ratings, bookmarks.
-- =====================================================================

-- Step 0: wipe-out (children first)
DROP TABLE IF EXISTS user_rating, title_bookmark, person_bookmark,
                     search_history, app_user CASCADE;

-- Step 1: users
-- password_hash holds a hash made by the application (never the plain
-- password). The database does not hash anything itself.
CREATE TABLE app_user (
    userid         serial       PRIMARY KEY,
    username       varchar(50)  NOT NULL UNIQUE,
    email          varchar(255) NOT NULL UNIQUE,
    password_hash  text         NOT NULL,
    created_at     timestamptz  NOT NULL DEFAULT now()
);

-- Step 2: search history (one row per search made by a user)
CREATE TABLE search_history (
    searchid     bigserial    PRIMARY KEY,
    userid       integer      NOT NULL REFERENCES app_user(userid) ON DELETE CASCADE,
    search_type  varchar(30)  NOT NULL,
    search_text  text         NOT NULL,
    searched_at  timestamptz  NOT NULL DEFAULT now()
);

-- Step 3: ratings given by users. One current rating per user and title.
CREATE TABLE user_rating (
    userid    integer     NOT NULL REFERENCES app_user(userid) ON DELETE CASCADE,
    tconst    varchar(10) NOT NULL REFERENCES title(tconst)    ON DELETE CASCADE,
    rating    smallint    NOT NULL CHECK (rating BETWEEN 1 AND 10),
    rated_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (userid, tconst)
);

-- Step 4: bookmarks of titles and of persons, each with an optional note
CREATE TABLE title_bookmark (
    userid         integer     NOT NULL REFERENCES app_user(userid) ON DELETE CASCADE,
    tconst         varchar(10) NOT NULL REFERENCES title(tconst)    ON DELETE CASCADE,
    note           text,
    bookmarked_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (userid, tconst)
);

CREATE TABLE person_bookmark (
    userid         integer     NOT NULL REFERENCES app_user(userid) ON DELETE CASCADE,
    nconst         varchar(10) NOT NULL REFERENCES person(nconst)   ON DELETE CASCADE,
    note           text,
    bookmarked_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (userid, nconst)
);

-- Step 5: check - the five new tables exist and are empty
SELECT 'app_user' AS table_name, count(*) AS row_count FROM app_user
UNION ALL SELECT 'search_history',  count(*) FROM search_history
UNION ALL SELECT 'user_rating',     count(*) FROM user_rating
UNION ALL SELECT 'title_bookmark',  count(*) FROM title_bookmark
UNION ALL SELECT 'person_bookmark', count(*) FROM person_bookmark
ORDER BY 1;
