-- =====================================================================
-- B2_build_movie_db.sql        (Portfolio Subproject 1, task 1-B.2)
--
-- WHAT IT DOES
--   Builds the redesigned Movie Data Model from the imported source
--   tables, then deletes the source tables.
--
-- BEFORE YOU RUN IT
--   imdb.backup, omdb_data.backup and wi.backup must already be loaded
--   into the SAME database. That gives these 9 source tables:
--   title_basics, title_akas, title_crew, title_episode,
--   title_principals, title_ratings, name_basics, omdb_data, wi
--
-- REPEATABLE?
--   Step 0 wipes everything this script (and C2 / D scripts) creates,
--   so the script can be run again. BUT step 9 drops the 9 source
--   tables, so before a re-run you must load the three backups again
--   (see the guide, section "Starting over").
--
-- PORTABLE
--   Contains no psql-only commands, so it also works in the pgAdmin
--   Query Tool. It never creates a database (not allowed on cit.ruc.dk).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Step 0: check that the source tables exist, then wipe old results
-- ---------------------------------------------------------------------
DO $$
DECLARE
    t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['title_basics','title_akas','title_crew','title_episode',
                             'title_principals','title_ratings','name_basics','omdb_data','wi']
    LOOP
        IF to_regclass('public.' || t) IS NULL THEN
            RAISE EXCEPTION 'Source table "%" is missing. Load imdb.backup, omdb_data.backup and wi.backup first.', t;
        END IF;
    END LOOP;
END $$;

-- Wipe-out of everything built by B2, C2 and the D scripts (children first;
-- CASCADE also removes dependent views and constraints).
DROP TABLE IF EXISTS word_weight, person_rating, user_rating, title_bookmark,
                     person_bookmark, search_history, app_user CASCADE;
DROP TABLE IF EXISTS word_index, title_person, crew_member, episode, title_alias,
                     known_for, person_profession, profession, title_genre, genre,
                     person, title CASCADE;

-- ---------------------------------------------------------------------
-- Step 1: create the new tables
-- ---------------------------------------------------------------------
-- title: one row per title. Merges title_basics + title_ratings (1:1)
-- + the two required OMDb columns (plot, poster).
-- averagerating is numeric(10,6) (source: numeric(5,1)) so that repeated
-- calls of rate() do not accumulate visible rounding errors.
CREATE TABLE title (
    tconst         varchar(10)  PRIMARY KEY,
    titletype      varchar(20),
    primarytitle   text,
    originaltitle  text,
    isadult        boolean,
    startyear      smallint,
    endyear        smallint,
    runtimeminutes integer,
    plot           text,
    poster         varchar(180),
    averagerating  numeric(10,6),
    numvotes       integer      NOT NULL DEFAULT 0
);

CREATE TABLE genre (
    genreid    serial       PRIMARY KEY,
    genrename  varchar(50)  NOT NULL UNIQUE
);

-- This is a Junction Table
CREATE TABLE title_genre (
    tconst   varchar(10) NOT NULL REFERENCES title(tconst) ON DELETE CASCADE,
    genreid  integer     NOT NULL REFERENCES genre(genreid),
    PRIMARY KEY (tconst, genreid)
);

-- person: keeps the nconst values (the frontend needs them).
CREATE TABLE person (
    nconst       varchar(10) PRIMARY KEY,
    primaryname  varchar(256),
    birthyear    smallint,
    deathyear    smallint
);

CREATE TABLE profession (
    professionid    serial       PRIMARY KEY,
    professionname  varchar(100) NOT NULL UNIQUE
);

CREATE TABLE person_profession (
    nconst        varchar(10) NOT NULL REFERENCES person(nconst) ON DELETE CASCADE,
    professionid  integer     NOT NULL REFERENCES profession(professionid),
    PRIMARY KEY (nconst, professionid)
);

CREATE TABLE known_for (
    nconst  varchar(10) NOT NULL REFERENCES person(nconst) ON DELETE CASCADE,
    tconst  varchar(10) NOT NULL REFERENCES title(tconst)  ON DELETE CASCADE,
    PRIMARY KEY (nconst, tconst)
);

-- title_alias: from title_akas. "types" and "attributes" are kept as
-- they came (see the report for why they were not split further).
CREATE TABLE title_alias (
    tconst          varchar(10) NOT NULL REFERENCES title(tconst) ON DELETE CASCADE,
    ordering        integer     NOT NULL,
    title           text,
    region          varchar(10),
    language        varchar(10),
    types           varchar(256),
    attributes      varchar(256),
    isoriginaltitle boolean,
    PRIMARY KEY (tconst, ordering)
);

CREATE TABLE episode (
    tconst        varchar(10) PRIMARY KEY REFERENCES title(tconst) ON DELETE CASCADE,
    parenttconst  varchar(10) NOT NULL    REFERENCES title(tconst) ON DELETE CASCADE,
    seasonnumber  integer,
    episodenumber integer
);

-- crew_member: replaces the comma-separated lists directors / writers.
CREATE TABLE crew_member (
    tconst  varchar(10) NOT NULL REFERENCES title(tconst)  ON DELETE CASCADE,
    nconst  varchar(10) NOT NULL REFERENCES person(nconst) ON DELETE CASCADE,
    role    varchar(10) NOT NULL CHECK (role IN ('director','writer')),
    PRIMARY KEY (tconst, nconst, role)
);

-- title_person: from title_principals (cast and main crew of a title).
CREATE TABLE title_person (
    tconst      varchar(10) NOT NULL REFERENCES title(tconst)  ON DELETE CASCADE,
    ordering    integer     NOT NULL,
    nconst      varchar(10) NOT NULL REFERENCES person(nconst) ON DELETE CASCADE,
    category    varchar(50),
    job         text,
    characters  text,
    PRIMARY KEY (tconst, ordering)
);

-- word_index: the provided inverted index "wi", now with a foreign key.
CREATE TABLE word_index (
    tconst  varchar(10) NOT NULL REFERENCES title(tconst) ON DELETE CASCADE,
    word    text        NOT NULL,
    field   char(1)     NOT NULL CHECK (field IN ('t','p','c','n')),
    lexeme  text,
    PRIMARY KEY (tconst, word, field)
);

-- ---------------------------------------------------------------------
-- Step 2: title  (basics + ratings + OMDb plot/poster)
--   * trim(): the source uses char(10), which pads with spaces.
--   * Years that are not 4 digits (e.g. the text \N) become NULL.
--   * OMDb writes the text N/A when a value is unknown; we store NULL.
-- ---------------------------------------------------------------------
INSERT INTO title (tconst, titletype, primarytitle, originaltitle, isadult,
                   startyear, endyear, runtimeminutes, plot, poster,
                   averagerating, numvotes)
SELECT trim(b.tconst),
       b.titletype,
       b.primarytitle,
       b.originaltitle,
       b.isadult,
       CASE WHEN b.startyear::text ~ '^[0-9]{4}$' THEN b.startyear::text::smallint END,
       CASE WHEN b.endyear::text   ~ '^[0-9]{4}$' THEN b.endyear::text::smallint   END,
       b.runtimeminutes,
       NULLIF(NULLIF(trim(o.plot),   'N/A'), ''),
       NULLIF(NULLIF(trim(o.poster), 'N/A'), ''),
       r.averagerating,
       COALESCE(r.numvotes, 0)
FROM title_basics b
LEFT JOIN omdb_data    o ON o.tconst = b.tconst
LEFT JOIN title_ratings r ON r.tconst = b.tconst;

-- ---------------------------------------------------------------------
-- Step 3: genres  (split "Drama,Romance" into separate rows)
-- ---------------------------------------------------------------------
INSERT INTO genre (genrename)
SELECT DISTINCT trim(g)
FROM title_basics b
CROSS JOIN LATERAL unnest(string_to_array(b.genres, ',')) AS g
WHERE b.genres IS NOT NULL AND trim(g) NOT IN ('', '\N');

INSERT INTO title_genre (tconst, genreid)
SELECT DISTINCT trim(b.tconst), ge.genreid
FROM title_basics b
CROSS JOIN LATERAL unnest(string_to_array(b.genres, ',')) AS g
JOIN genre ge ON ge.genrename = trim(g);

-- ---------------------------------------------------------------------
-- Step 4: persons, professions, known-for titles
-- ---------------------------------------------------------------------
INSERT INTO person (nconst, primaryname, birthyear, deathyear)
SELECT trim(n.nconst),
       n.primaryname,
       CASE WHEN n.birthyear::text ~ '^[0-9]{4}$' THEN n.birthyear::text::smallint END,
       CASE WHEN n.deathyear::text ~ '^[0-9]{4}$' THEN n.deathyear::text::smallint END
FROM name_basics n;

INSERT INTO profession (professionname)
SELECT DISTINCT trim(p)
FROM name_basics n
CROSS JOIN LATERAL unnest(string_to_array(n.primaryprofession, ',')) AS p
WHERE n.primaryprofession IS NOT NULL AND trim(p) NOT IN ('', '\N');

INSERT INTO person_profession (nconst, professionid)
SELECT DISTINCT trim(n.nconst), pr.professionid
FROM name_basics n
CROSS JOIN LATERAL unnest(string_to_array(n.primaryprofession, ',')) AS p
JOIN profession pr ON pr.professionname = trim(p);

-- Dangling references (titles that do not exist) are dropped by the join.
INSERT INTO known_for (nconst, tconst)
SELECT DISTINCT trim(n.nconst), t.tconst
FROM name_basics n
CROSS JOIN LATERAL unnest(string_to_array(n.knownfortitles, ',')) AS k
JOIN title t ON t.tconst = trim(k);

-- ---------------------------------------------------------------------
-- Step 5: aliases and episodes (dangling references removed by the joins)
-- ---------------------------------------------------------------------
INSERT INTO title_alias (tconst, ordering, title, region, language, types, attributes, isoriginaltitle)
SELECT t.tconst, a.ordering, a.title, a.region, a.language, a.types, a.attributes, a.isoriginaltitle
FROM title_akas a
JOIN title t ON t.tconst = trim(a.titleid)
ON CONFLICT DO NOTHING;

INSERT INTO episode (tconst, parenttconst, seasonnumber, episodenumber)
SELECT t.tconst, p.tconst, e.seasonnumber, e.episodenumber
FROM title_episode e
JOIN title t ON t.tconst = trim(e.tconst)
JOIN title p ON p.tconst = trim(e.parenttconst)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- Step 6: crew (directors and writers become one row per person)
-- ---------------------------------------------------------------------
INSERT INTO crew_member (tconst, nconst, role)
SELECT DISTINCT t.tconst, pe.nconst, 'director'
FROM title_crew c
CROSS JOIN LATERAL unnest(string_to_array(c.directors, ',')) AS d
JOIN title  t  ON t.tconst  = trim(c.tconst)
JOIN person pe ON pe.nconst = trim(d);

INSERT INTO crew_member (tconst, nconst, role)
SELECT DISTINCT t.tconst, pe.nconst, 'writer'
FROM title_crew c
CROSS JOIN LATERAL unnest(string_to_array(c.writers, ',')) AS w
JOIN title  t  ON t.tconst  = trim(c.tconst)
JOIN person pe ON pe.nconst = trim(w);

-- ---------------------------------------------------------------------
-- Step 7: title_person (cast and crew), only rows with valid references
-- ---------------------------------------------------------------------
INSERT INTO title_person (tconst, ordering, nconst, category, job, characters)
SELECT t.tconst, p.ordering, pe.nconst, p.category, NULLIF(p.job, '\N'), NULLIF(p.characters, '\N')
FROM title_principals p
JOIN title  t  ON t.tconst  = trim(p.tconst)
JOIN person pe ON pe.nconst = trim(p.nconst)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- Step 8: word index (only words of titles that exist)
-- ---------------------------------------------------------------------
INSERT INTO word_index (tconst, word, field, lexeme)
SELECT t.tconst, w.word, w.field, w.lexeme
FROM wi w
JOIN title t ON t.tconst = trim(w.tconst)
WHERE w.field IN ('t','p','c','n')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- Step 9: remove the original source tables
-- ---------------------------------------------------------------------
DROP TABLE title_akas, title_basics, title_crew, title_episode,
           title_principals, title_ratings, name_basics, omdb_data, wi;

-- ---------------------------------------------------------------------
-- Step 10: quick check - row counts of the new tables
-- ---------------------------------------------------------------------
SELECT 'title' AS table_name, count(*) AS row_count FROM title
UNION ALL SELECT 'genre',             count(*) FROM genre
UNION ALL SELECT 'title_genre',       count(*) FROM title_genre
UNION ALL SELECT 'person',            count(*) FROM person
UNION ALL SELECT 'profession',        count(*) FROM profession
UNION ALL SELECT 'person_profession', count(*) FROM person_profession
UNION ALL SELECT 'known_for',         count(*) FROM known_for
UNION ALL SELECT 'title_alias',       count(*) FROM title_alias
UNION ALL SELECT 'episode',           count(*) FROM episode
UNION ALL SELECT 'crew_member',       count(*) FROM crew_member
UNION ALL SELECT 'title_person',      count(*) FROM title_person
UNION ALL SELECT 'word_index',        count(*) FROM word_index
ORDER BY 1;
