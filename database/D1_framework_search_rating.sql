-- =====================================================================
-- D1_framework_search_rating.sql      (Portfolio Subproject 1, 1-D.1 to 1-D.3)
--
-- Contains: helper function, user management, bookmarks, history
-- retrieval (1-D.1), string_search() (1-D.2), rate() (1-D.3).
--
-- BEFORE YOU RUN IT: B2 and C2 must have been run.
-- REPEATABLE: yes (CREATE OR REPLACE).
-- RUN ORDER OF D SCRIPTS: D1 first, then D2.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Helper: turns a search text into a LIKE pattern that finds the text
-- as a substring. The characters \ % _ have a special meaning in LIKE,
-- so they are escaped to be treated as ordinary characters.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION like_pattern(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT '%' || replace(replace(replace(p, '\', '\\'), '%', '\%'), '_', '\_') || '%'
$$;

-- =====================================================================
-- 1-D.1  USERS
-- =====================================================================

-- register_user: creates a user and returns the new userid.
CREATE OR REPLACE FUNCTION register_user(p_username varchar, p_email varchar, p_password_hash text)
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
    v_userid integer;
BEGIN
    IF coalesce(trim(p_username),'') = '' OR coalesce(trim(p_email),'') = ''
       OR coalesce(p_password_hash,'') = '' THEN
        RAISE EXCEPTION 'username, email and password_hash must not be empty';
    END IF;
    INSERT INTO app_user (username, email, password_hash)
    VALUES (trim(p_username), trim(p_email), p_password_hash)
    RETURNING userid INTO v_userid;
    RETURN v_userid;
EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'Username or email is already in use' USING ERRCODE = '23505';
END $$;

-- get_user_for_login: lets the backend fetch the stored hash to check a login.
CREATE OR REPLACE FUNCTION get_user_for_login(p_username varchar)
RETURNS TABLE (userid integer, password_hash text) LANGUAGE sql STABLE AS $$
    SELECT u.userid, u.password_hash FROM app_user u WHERE u.username = p_username
$$;

-- update_user_email
CREATE OR REPLACE PROCEDURE update_user_email(p_userid integer, p_email varchar)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE app_user SET email = trim(p_email) WHERE userid = p_userid;
    IF NOT FOUND THEN RAISE EXCEPTION 'User % does not exist', p_userid; END IF;
END $$;

-- =====================================================================
-- 1-D.3 (part)  UNDO A RATING
--   Needed by delete_user() and useful on its own. Reverses the effect
--   of the user's rating on the title's average and vote count.
-- =====================================================================
CREATE OR REPLACE FUNCTION remove_rating(p_userid integer, p_tconst varchar)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE
    v_old  smallint;
    v_avg  numeric;
    v_n    integer;
BEGIN
    SELECT rating INTO v_old FROM user_rating WHERE userid = p_userid AND tconst = p_tconst;
    IF NOT FOUND THEN
        RETURN false;
    END IF;

    SELECT averagerating, numvotes INTO v_avg, v_n
    FROM title WHERE tconst = p_tconst FOR UPDATE;

    IF v_n <= 1 THEN
        UPDATE title SET averagerating = NULL, numvotes = 0 WHERE tconst = p_tconst;
    ELSE
        UPDATE title
        SET averagerating = round((v_avg * v_n - v_old) / (v_n - 1), 6),
            numvotes      = v_n - 1
        WHERE tconst = p_tconst;
    END IF;

    DELETE FROM user_rating WHERE userid = p_userid AND tconst = p_tconst;
    RETURN true;
END $$;

-- delete_user: first undoes all the user's ratings (so title averages stay
-- correct), then deletes the user. History and bookmarks go by CASCADE.
CREATE OR REPLACE PROCEDURE delete_user(p_userid integer)
LANGUAGE plpgsql AS $$
DECLARE
    r record;
BEGIN
    FOR r IN SELECT tconst FROM user_rating WHERE userid = p_userid LOOP
        PERFORM remove_rating(p_userid, r.tconst);
    END LOOP;
    DELETE FROM app_user WHERE userid = p_userid;
END $$;

-- =====================================================================
-- 1-D.1  BOOKMARKS AND NOTES
--   Adding a bookmark that already exists only updates the note
--   (a NULL note keeps the old note).
-- =====================================================================
CREATE OR REPLACE PROCEDURE add_title_bookmark(p_userid integer, p_tconst varchar, p_note text DEFAULT NULL)
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO title_bookmark (userid, tconst, note)
    VALUES (p_userid, p_tconst, p_note)
    ON CONFLICT (userid, tconst)
    DO UPDATE SET note = COALESCE(EXCLUDED.note, title_bookmark.note);
END $$;

CREATE OR REPLACE PROCEDURE remove_title_bookmark(p_userid integer, p_tconst varchar)
LANGUAGE sql AS $$
    DELETE FROM title_bookmark WHERE userid = p_userid AND tconst = p_tconst;
$$;

CREATE OR REPLACE PROCEDURE add_person_bookmark(p_userid integer, p_nconst varchar, p_note text DEFAULT NULL)
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO person_bookmark (userid, nconst, note)
    VALUES (p_userid, p_nconst, p_note)
    ON CONFLICT (userid, nconst)
    DO UPDATE SET note = COALESCE(EXCLUDED.note, person_bookmark.note);
END $$;

CREATE OR REPLACE PROCEDURE remove_person_bookmark(p_userid integer, p_nconst varchar)
LANGUAGE sql AS $$
    DELETE FROM person_bookmark WHERE userid = p_userid AND nconst = p_nconst;
$$;

-- =====================================================================
-- 1-D.1  RETRIEVING BOOKMARKS, SEARCH HISTORY, RATING HISTORY
-- =====================================================================
CREATE OR REPLACE FUNCTION get_title_bookmarks(p_userid integer)
RETURNS TABLE (tconst varchar, primarytitle text, note text, bookmarked_at timestamptz)
LANGUAGE sql STABLE AS $$
    SELECT b.tconst, t.primarytitle, b.note, b.bookmarked_at
    FROM title_bookmark b JOIN title t ON t.tconst = b.tconst
    WHERE b.userid = p_userid
    ORDER BY b.bookmarked_at DESC
$$;

CREATE OR REPLACE FUNCTION get_person_bookmarks(p_userid integer)
RETURNS TABLE (nconst varchar, primaryname varchar, note text, bookmarked_at timestamptz)
LANGUAGE sql STABLE AS $$
    SELECT b.nconst, p.primaryname, b.note, b.bookmarked_at
    FROM person_bookmark b JOIN person p ON p.nconst = b.nconst
    WHERE b.userid = p_userid
    ORDER BY b.bookmarked_at DESC
$$;

CREATE OR REPLACE FUNCTION get_search_history(p_userid integer, p_limit integer DEFAULT 50)
RETURNS TABLE (searchid bigint, search_type varchar, search_text text, searched_at timestamptz)
LANGUAGE sql STABLE AS $$
    SELECT h.searchid, h.search_type, h.search_text, h.searched_at
    FROM search_history h
    WHERE h.userid = p_userid
    ORDER BY h.searched_at DESC, h.searchid DESC
    LIMIT p_limit
$$;

CREATE OR REPLACE FUNCTION get_rating_history(p_userid integer)
RETURNS TABLE (tconst varchar, primarytitle text, rating smallint, rated_at timestamptz)
LANGUAGE sql STABLE AS $$
    SELECT r.tconst, t.primarytitle, r.rating, r.rated_at
    FROM user_rating r JOIN title t ON t.tconst = r.tconst
    WHERE r.userid = p_userid
    ORDER BY r.rated_at DESC
$$;

-- =====================================================================
-- 1-D.2  string_search(S)
--   Titles where S is a substring of the title OR of the plot.
--   Case-insensitive (the task does not say; this is the more useful
--   choice). If p_userid is given, the search is stored in the history.
--   Without a user (anonymous search) nothing is stored.
-- =====================================================================
CREATE OR REPLACE FUNCTION string_search(p_search text, p_userid integer DEFAULT NULL)
RETURNS TABLE (tconst varchar, primarytitle text)
LANGUAGE plpgsql AS $$
#variable_conflict use_column
BEGIN
    IF coalesce(trim(p_search), '') = '' THEN
        RAISE EXCEPTION 'The search string must not be empty';
    END IF;

    IF p_userid IS NOT NULL THEN
        INSERT INTO search_history (userid, search_type, search_text)
        VALUES (p_userid, 'string_search', p_search);
    END IF;

    RETURN QUERY
    SELECT t.tconst, t.primarytitle
    FROM title t
    WHERE t.primarytitle ILIKE like_pattern(p_search)
       OR t.plot         ILIKE like_pattern(p_search)
    ORDER BY t.numvotes DESC, t.primarytitle;
END $$;

-- =====================================================================
-- 1-D.3  rate(user, title, rating)
--   * rating must be an integer 1..10
--   * a title's average is the mean of all its votes, so
--       new vote:      avg' = (avg*n + r) / (n+1),   n' = n+1
--   * if the user already rated this title, the old vote is
--     "redrawn" and replaced:   avg' = (avg*n - old + r) / n,  n' = n
--   * the rating history (table user_rating) is updated as a side effect
--   * returns the title's new average rating
--   * FOR UPDATE locks the title row so two simultaneous ratings
--     cannot overwrite each other's update.
-- =====================================================================
CREATE OR REPLACE FUNCTION rate(p_userid integer, p_tconst varchar, p_rating integer)
RETURNS numeric LANGUAGE plpgsql AS $$
DECLARE
    v_old      smallint;
    v_avg      numeric;
    v_n        integer;
    v_new_avg  numeric;
    v_new_n    integer;
BEGIN
    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 10 THEN
        RAISE EXCEPTION 'The rating must be an integer between 1 and 10 (got %)', p_rating;
    END IF;
    PERFORM 1 FROM app_user WHERE userid = p_userid;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User % does not exist', p_userid;
    END IF;

    SELECT averagerating, numvotes INTO v_avg, v_n
    FROM title WHERE tconst = p_tconst FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Title % does not exist', p_tconst;
    END IF;
    v_avg := COALESCE(v_avg, 0);

    SELECT rating INTO v_old FROM user_rating WHERE userid = p_userid AND tconst = p_tconst;
    IF FOUND THEN
        v_new_n   := GREATEST(v_n, 1);
        v_new_avg := (v_avg * v_n - v_old + p_rating) / v_new_n;
    ELSE
        v_new_n   := v_n + 1;
        v_new_avg := (v_avg * v_n + p_rating) / v_new_n;
    END IF;

    UPDATE title
    SET averagerating = round(v_new_avg, 6), numvotes = v_new_n
    WHERE tconst = p_tconst;

    INSERT INTO user_rating (userid, tconst, rating)
    VALUES (p_userid, p_tconst, p_rating)
    ON CONFLICT (userid, tconst)
    DO UPDATE SET rating = EXCLUDED.rating, rated_at = now();

    RETURN round(v_new_avg, 6);
END $$;
