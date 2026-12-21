-- =====================================================================
-- D2_advanced_search_and_indexes.sql   (Portfolio Subproject 1, 1-D.4 to 1-D.14 and 1-E)
--
-- BEFORE YOU RUN IT: B2, C2 and D1 must have been run.
-- REPEATABLE: yes. Tables created here are dropped first; functions use
--   CREATE OR REPLACE.
-- RUNNING TIME: Step "word_weight" (1-D.14) and "person_rating" (1-D.7)
--   read a lot of data; on the full dataset allow some minutes.
-- =====================================================================

DROP TABLE IF EXISTS word_weight, person_rating CASCADE;
DROP VIEW  IF EXISTS v_title_person CASCADE;

-- ---------------------------------------------------------------------
-- Helper: cleans a keyword list (lower-case, trimmed, no blanks, no
-- duplicates). All keyword functions use it.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION keyword_set(p text[])
RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
    SELECT COALESCE(array_agg(DISTINCT lower(trim(k))), '{}')
    FROM unnest(p) AS k
    WHERE trim(k) <> ''
$$;

-- ---------------------------------------------------------------------
-- View (hint in 1-D.6): the most important columns of title, title_person
-- and person in one virtual table.
-- ---------------------------------------------------------------------
CREATE VIEW v_title_person AS
SELECT t.tconst, t.primarytitle, t.averagerating, t.numvotes,
       tp.ordering, tp.category, tp.characters,
       p.nconst, p.primaryname
FROM title t
JOIN title_person tp ON tp.tconst = t.tconst
JOIN person p        ON p.nconst  = tp.nconst;

-- =====================================================================
-- 1-D.7  NAME RATING  (created first because later functions use it)
--   rating = sum(averagerating * numvotes) / sum(numvotes)
--   over all titles the person is listed for in title_person.
--   Titles with more votes therefore weigh more.
-- =====================================================================
CREATE TABLE person_rating (
    nconst       varchar(10)  PRIMARY KEY REFERENCES person(nconst) ON DELETE CASCADE,
    rating       numeric(6,3) NOT NULL,
    total_votes  bigint       NOT NULL
);

CREATE OR REPLACE PROCEDURE refresh_person_ratings()
LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM person_rating;
    INSERT INTO person_rating (nconst, rating, total_votes)
    SELECT x.nconst,
           round(sum(t.averagerating * t.numvotes) / sum(t.numvotes), 3),
           sum(t.numvotes)
    FROM (SELECT DISTINCT tconst, nconst FROM title_person) x
    JOIN title t ON t.tconst = x.tconst
    WHERE t.numvotes > 0 AND t.averagerating IS NOT NULL
    GROUP BY x.nconst;
END $$;

CALL refresh_person_ratings();

-- =====================================================================
-- 1-D.4  structured_string_search(title, plot, characters, person name)
--   * case-insensitive substring match on each of the four fields
--   * an empty or NULL parameter means "no condition on this field"
--   * characters and person name must be satisfied by the SAME cast row
--     (e.g. "actor X playing character Y")
--   * search is stored in the history if p_userid is given
-- =====================================================================
CREATE OR REPLACE FUNCTION structured_string_search(
        p_title text, p_plot text, p_characters text, p_person text,
        p_userid integer DEFAULT NULL)
RETURNS TABLE (tconst varchar, primarytitle text)
LANGUAGE plpgsql AS $$
#variable_conflict use_column
DECLARE
    v_title  text := coalesce(trim(p_title), '');
    v_plot   text := coalesce(trim(p_plot), '');
    v_chars  text := coalesce(trim(p_characters), '');
    v_person text := coalesce(trim(p_person), '');
BEGIN
    IF v_title = '' AND v_plot = '' AND v_chars = '' AND v_person = '' THEN
        RAISE EXCEPTION 'At least one of the four search fields must be given';
    END IF;

    IF p_userid IS NOT NULL THEN
        INSERT INTO search_history (userid, search_type, search_text)
        VALUES (p_userid, 'structured_string_search',
                format('title=%s | plot=%s | characters=%s | person=%s',
                       v_title, v_plot, v_chars, v_person));
    END IF;

    RETURN QUERY
    SELECT t.tconst, t.primarytitle
    FROM title t
    WHERE (v_title = '' OR t.primarytitle ILIKE like_pattern(v_title))
      AND (v_plot  = '' OR t.plot         ILIKE like_pattern(v_plot))
      AND (v_chars = '' AND v_person = ''
           OR EXISTS (SELECT 1
                      FROM title_person tp
                      JOIN person p ON p.nconst = tp.nconst
                      WHERE tp.tconst = t.tconst
                        AND (v_chars  = '' OR tp.characters ILIKE like_pattern(v_chars))
                        AND (v_person = '' OR p.primaryname ILIKE like_pattern(v_person))))
    ORDER BY t.numvotes DESC, t.primarytitle;
END $$;

-- =====================================================================
-- 1-D.5  FINDING NAMES
--   find_names:      persons whose name contains the search text
--   names_in_title:  the persons listed for a title, with their role
-- =====================================================================
CREATE OR REPLACE FUNCTION find_names(p_search text, p_userid integer DEFAULT NULL)
RETURNS TABLE (nconst varchar, primaryname varchar, rating numeric)
LANGUAGE plpgsql AS $$
#variable_conflict use_column
BEGIN
    IF coalesce(trim(p_search), '') = '' THEN
        RAISE EXCEPTION 'The search string must not be empty';
    END IF;
    IF p_userid IS NOT NULL THEN
        INSERT INTO search_history (userid, search_type, search_text)
        VALUES (p_userid, 'find_names', p_search);
    END IF;
    RETURN QUERY
    SELECT p.nconst, p.primaryname, pr.rating
    FROM person p
    LEFT JOIN person_rating pr ON pr.nconst = p.nconst
    WHERE p.primaryname ILIKE like_pattern(p_search)
    ORDER BY pr.rating DESC NULLS LAST, p.primaryname;
END $$;

CREATE OR REPLACE FUNCTION names_in_title(p_tconst varchar)
RETURNS TABLE (nconst varchar, primaryname varchar, category varchar, characters text)
LANGUAGE sql STABLE AS $$
    SELECT p.nconst, p.primaryname, tp.category, tp.characters
    FROM title_person tp JOIN person p ON p.nconst = tp.nconst
    WHERE tp.tconst = p_tconst
    ORDER BY tp.ordering
$$;

-- =====================================================================
-- 1-D.6  FINDING CO-PLAYERS
--   Given an actor's name (exact, case-insensitive), return the actors
--   who appear in the most of the same titles. "Actor" = category
--   'actor' or 'actress'. If several persons share the name, their
--   titles are counted together.
-- =====================================================================
CREATE OR REPLACE FUNCTION co_players(p_name text, p_limit integer DEFAULT 10)
RETURNS TABLE (nconst varchar, primaryname varchar, frequency bigint)
LANGUAGE sql STABLE AS $$
    SELECT p2.nconst, p2.primaryname, count(DISTINCT a2.tconst) AS frequency
    FROM person p1
    JOIN title_person a1 ON a1.nconst = p1.nconst AND a1.category IN ('actor','actress')
    JOIN title_person a2 ON a2.tconst = a1.tconst AND a2.nconst <> a1.nconst
                        AND a2.category IN ('actor','actress')
    JOIN person p2       ON p2.nconst = a2.nconst
    WHERE lower(p1.primaryname) = lower(trim(p_name))
    GROUP BY p2.nconst, p2.primaryname
    ORDER BY frequency DESC, p2.primaryname
    LIMIT p_limit
$$;

-- =====================================================================
-- 1-D.8  POPULAR ACTORS
--   The actors of a title, most popular (highest name rating) first.
--   Actors without a name rating come last.
-- =====================================================================
CREATE OR REPLACE FUNCTION popular_actors_in_title(p_tconst varchar)
RETURNS TABLE (nconst varchar, primaryname varchar, rating numeric)
LANGUAGE sql STABLE AS $$
    SELECT DISTINCT p.nconst, p.primaryname, pr.rating
    FROM title_person tp
    JOIN person p ON p.nconst = tp.nconst
    LEFT JOIN person_rating pr ON pr.nconst = p.nconst
    WHERE tp.tconst = p_tconst AND tp.category IN ('actor','actress')
    ORDER BY pr.rating DESC NULLS LAST, p.primaryname
$$;

-- =====================================================================
-- 1-D.9  SIMILAR MOVIES
--   Similarity score = 2 * (number of shared genres)
--                    + 1 * (number of shared persons in title_person)
--   Titles with score 0 are not returned. Ties: more votes first.
-- =====================================================================
CREATE OR REPLACE FUNCTION similar_titles(p_tconst varchar, p_limit integer DEFAULT 10)
RETURNS TABLE (tconst varchar, primarytitle text, similarity integer)
LANGUAGE sql STABLE AS $$
    WITH g AS (
        SELECT g2.tconst, count(*) AS n
        FROM title_genre g1
        JOIN title_genre g2 ON g2.genreid = g1.genreid AND g2.tconst <> g1.tconst
        WHERE g1.tconst = p_tconst
        GROUP BY g2.tconst
    ), p AS (
        SELECT p2.tconst, count(DISTINCT p2.nconst) AS n
        FROM title_person p1
        JOIN title_person p2 ON p2.nconst = p1.nconst AND p2.tconst <> p1.tconst
        WHERE p1.tconst = p_tconst
        GROUP BY p2.tconst
    )
    SELECT t.tconst, t.primarytitle,
           (2 * coalesce(g.n, 0) + coalesce(p.n, 0))::integer AS similarity
    FROM title t
    LEFT JOIN g ON g.tconst = t.tconst
    LEFT JOIN p ON p.tconst = t.tconst
    WHERE g.tconst IS NOT NULL OR p.tconst IS NOT NULL
    ORDER BY similarity DESC, t.numvotes DESC, t.primarytitle
    LIMIT p_limit
$$;

-- =====================================================================
-- 1-D.10  FREQUENT PERSON WORDS
--   Words of all titles the person is listed for (via word_index),
--   counted by the number of those titles containing the word.
-- =====================================================================
CREATE OR REPLACE FUNCTION person_words(p_name text, p_limit integer DEFAULT 10)
RETURNS TABLE (word text, frequency bigint)
LANGUAGE sql STABLE AS $$
    SELECT lower(w.word) AS word, count(DISTINCT w.tconst) AS frequency
    FROM person p
    JOIN title_person tp ON tp.nconst = p.nconst
    JOIN word_index w    ON w.tconst  = tp.tconst
    WHERE lower(p.primaryname) = lower(trim(p_name))
    GROUP BY lower(w.word)
    ORDER BY frequency DESC, word
    LIMIT p_limit
$$;

-- =====================================================================
-- 1-D.11  EXACT-MATCH QUERYING   exact_match(ARRAY['word1','word2'])
--   Titles that contain ALL keywords (in any indexed field).
-- =====================================================================
CREATE OR REPLACE FUNCTION exact_match(p_keywords text[], p_userid integer DEFAULT NULL)
RETURNS TABLE (tconst varchar, primarytitle text)
LANGUAGE plpgsql AS $$
#variable_conflict use_column
DECLARE
    v_kw text[] := keyword_set(p_keywords);
BEGIN
    IF cardinality(v_kw) = 0 THEN
        RAISE EXCEPTION 'Give at least one keyword';
    END IF;
    IF p_userid IS NOT NULL THEN
        INSERT INTO search_history (userid, search_type, search_text)
        VALUES (p_userid, 'exact_match', array_to_string(v_kw, ' '));
    END IF;
    RETURN QUERY
    SELECT t.tconst, t.primarytitle
    FROM title t
    WHERE t.tconst IN (SELECT w.tconst
                       FROM word_index w
                       WHERE lower(w.word) = ANY (v_kw)
                       GROUP BY w.tconst
                       HAVING count(DISTINCT lower(w.word)) = cardinality(v_kw))
    ORDER BY t.numvotes DESC, t.primarytitle;
END $$;

-- =====================================================================
-- 1-D.12  BEST-MATCH QUERYING   best_match(ARRAY['word1','word2'])
--   Rank = number of different keywords found in the title.
--   Titles matching at least one keyword, highest rank first.
-- =====================================================================
CREATE OR REPLACE FUNCTION best_match(p_keywords text[], p_userid integer DEFAULT NULL)
RETURNS TABLE (tconst varchar, primarytitle text, rank integer)
LANGUAGE plpgsql AS $$
#variable_conflict use_column
DECLARE
    v_kw text[] := keyword_set(p_keywords);
BEGIN
    IF cardinality(v_kw) = 0 THEN
        RAISE EXCEPTION 'Give at least one keyword';
    END IF;
    IF p_userid IS NOT NULL THEN
        INSERT INTO search_history (userid, search_type, search_text)
        VALUES (p_userid, 'best_match', array_to_string(v_kw, ' '));
    END IF;
    RETURN QUERY
    SELECT t.tconst, t.primarytitle, m.n::integer
    FROM (SELECT w.tconst, count(DISTINCT lower(w.word)) AS n
          FROM word_index w
          WHERE lower(w.word) = ANY (v_kw)
          GROUP BY w.tconst) m
    JOIN title t ON t.tconst = m.tconst
    ORDER BY m.n DESC, t.numvotes DESC, t.primarytitle;
END $$;

-- =====================================================================
-- 1-D.13  WORD-TO-WORDS QUERYING   word_to_words(ARRAY['word1','word2'])
--   (1) titles matching all keywords (exact_match),
--   (2) count, for every other word, in how many of these titles it
--       occurs, (3) return the most frequent words.
--   The query's own keywords are left out of the answer.
-- =====================================================================
CREATE OR REPLACE FUNCTION word_to_words(p_keywords text[], p_limit integer DEFAULT 10)
RETURNS TABLE (word text, frequency bigint)
LANGUAGE sql STABLE AS $$
    SELECT lower(w.word) AS word, count(DISTINCT w.tconst) AS frequency
    FROM exact_match(p_keywords) m
    JOIN word_index w ON w.tconst = m.tconst
    WHERE lower(w.word) <> ALL (keyword_set(p_keywords))
    GROUP BY lower(w.word)
    ORDER BY frequency DESC, word
    LIMIT p_limit
$$;

-- =====================================================================
-- 1-D.14  WEIGHTED INDEX (TF-IDF variant) AND WEIGHTED QUERYING
--   word_weight(tconst, word, weight)
--   tf  = 1 + ln(number of fields t/p/c/n the word occurs in for the title)
--   idf = ln(N / df)   N = number of titles in the index,
--                      df = number of titles containing the word
--   weight = tf * idf.  Words occurring in every title (idf = 0) are left out.
-- =====================================================================
CREATE TABLE word_weight (
    tconst  varchar(10) NOT NULL REFERENCES title(tconst) ON DELETE CASCADE,
    word    text        NOT NULL,
    weight  real        NOT NULL,
    PRIMARY KEY (tconst, word)
);

CREATE OR REPLACE PROCEDURE rebuild_word_weights()
LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM word_weight;
    INSERT INTO word_weight (tconst, word, weight)
    WITH tf AS (
        SELECT tconst, lower(word) AS word, count(DISTINCT field) AS n_fields
        FROM word_index
        GROUP BY tconst, lower(word)
    ), df AS (
        SELECT word, count(*) AS df FROM tf GROUP BY word
    ), n AS (
        SELECT count(DISTINCT tconst) AS n FROM tf
    )
    SELECT tf.tconst, tf.word,
           ((1 + ln(tf.n_fields)) * ln(n.n::numeric / df.df))::real
    FROM tf
    JOIN df USING (word)
    CROSS JOIN n
    WHERE n.n > df.df;
END $$;

CALL rebuild_word_weights();

-- weighted_match: like best_match, but titles are ranked by the SUM of the
-- weights of the matching keywords.
CREATE OR REPLACE FUNCTION weighted_match(p_keywords text[], p_userid integer DEFAULT NULL,
                                          p_limit integer DEFAULT 20)
RETURNS TABLE (tconst varchar, primarytitle text, score real)
LANGUAGE plpgsql AS $$
#variable_conflict use_column
DECLARE
    v_kw text[] := keyword_set(p_keywords);
BEGIN
    IF cardinality(v_kw) = 0 THEN
        RAISE EXCEPTION 'Give at least one keyword';
    END IF;
    IF p_userid IS NOT NULL THEN
        INSERT INTO search_history (userid, search_type, search_text)
        VALUES (p_userid, 'weighted_match', array_to_string(v_kw, ' '));
    END IF;
    RETURN QUERY
    SELECT t.tconst, t.primarytitle, sum(ww.weight)::real AS score
    FROM word_weight ww
    JOIN title t ON t.tconst = ww.tconst
    WHERE ww.word = ANY (v_kw)
    GROUP BY t.tconst, t.primarytitle, t.numvotes
    ORDER BY score DESC, t.numvotes DESC, t.primarytitle
    LIMIT p_limit;
END $$;

-- =====================================================================
-- 1-E  INDEXES  (primary keys already create an index on their columns)
-- =====================================================================
-- Look up all titles of a person (co_players, person_words, similar_titles,
-- refresh_person_ratings). The primary key (tconst, ordering) cannot help here.
CREATE INDEX IF NOT EXISTS idx_title_person_nconst   ON title_person (nconst);
-- Find all titles of a genre (similar_titles). PK (tconst, genreid) cannot help.
CREATE INDEX IF NOT EXISTS idx_title_genre_genreid   ON title_genre (genreid);
-- Find a person by exact name, case-insensitively (co_players, person_words).
CREATE INDEX IF NOT EXISTS idx_person_lower_name     ON person (lower(primaryname));
-- Keyword lookup in the inverted index (exact_match, best_match, ...).
CREATE INDEX IF NOT EXISTS idx_word_index_lower_word ON word_index (lower(word), tconst);
CREATE INDEX IF NOT EXISTS idx_word_weight_word      ON word_weight (word);
-- Newest history first for one user.
CREATE INDEX IF NOT EXISTS idx_search_history_user   ON search_history (userid, searched_at DESC);
-- Foreign keys that are not the first column of a primary key.
CREATE INDEX IF NOT EXISTS idx_crew_member_nconst    ON crew_member (nconst);
CREATE INDEX IF NOT EXISTS idx_known_for_tconst      ON known_for (tconst);
CREATE INDEX IF NOT EXISTS idx_episode_parent        ON episode (parenttconst);
CREATE INDEX IF NOT EXISTS idx_user_rating_tconst    ON user_rating (tconst);
CREATE INDEX IF NOT EXISTS idx_title_bookmark_tconst ON title_bookmark (tconst);

-- OPTIONAL (not run automatically): trigram indexes would speed up the
-- substring searches (string_search, find_names). They need the extension
-- pg_trgm, which you may not be allowed to create on cit.ruc.dk.
--   CREATE EXTENSION IF NOT EXISTS pg_trgm;
--   CREATE INDEX idx_title_primarytitle_trgm ON title USING gin (primarytitle gin_trgm_ops);
--   CREATE INDEX idx_title_plot_trgm         ON title USING gin (plot gin_trgm_ops);
--   CREATE INDEX idx_person_name_trgm        ON person USING gin (primaryname gin_trgm_ops);

ANALYZE;
