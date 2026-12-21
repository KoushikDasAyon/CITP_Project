-- =====================================================================
-- F_test_script.sql                    (Portfolio Subproject 1, task 1-F)
--
-- Runs every function and procedure from 1-D. For everything that
-- changes data, the data is shown BEFORE and AFTER.
--
-- HOW TO RUN (psql or the pgAdmin PSQL Tool - NOT the Query Tool, because
-- this file uses psql commands such as \qecho and \gset):
--   psql -h <host> -U <user> -d <database> -f F_test_script.sql -o F_test_output.txt
-- Examples to test with (titles, names, words) are picked automatically
-- from the data, so the script works on any copy of the data.
-- The script removes its own test users at the end, so it can be re-run.
-- =====================================================================
\pset null '(null)'
\pset pager off
\timing off

\qecho ======================================================================
\qecho TEST OUTPUT - Portfolio Subproject 1
\qecho ======================================================================

-- ---------------------------------------------------------------------
-- 0. Preparation: remove old test users, pick examples from the data
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 0. PREPARATION
DO $$
DECLARE u record;
BEGIN
    FOR u IN SELECT userid FROM app_user WHERE username IN ('test_alice','test_bob') LOOP
        CALL delete_user(u.userid);
    END LOOP;
END $$;

-- most voted title, and the least voted title that has a cast (normally one without any votes)
SELECT tconst AS top_tconst, primarytitle AS top_title FROM title
WHERE numvotes > 0 ORDER BY numvotes DESC, tconst LIMIT 1 \gset
SELECT t.tconst AS unrated_tconst, t.primarytitle AS unrated_title FROM title t
WHERE EXISTS (SELECT 1 FROM title_person tp WHERE tp.tconst = t.tconst)
ORDER BY t.numvotes, t.tconst LIMIT 1 \gset
-- a person listed for that least-voted title (used to show name ratings change)
SELECT p.nconst AS low_nconst, p.primaryname AS low_name
FROM title_person tp JOIN person p ON p.nconst = tp.nconst
WHERE tp.tconst = :'unrated_tconst' ORDER BY tp.ordering LIMIT 1 \gset
-- a search word taken from the top title
SELECT coalesce((regexp_match(primarytitle, '[A-Za-z]{4,}'))[1], 'the') AS term
FROM title WHERE tconst = :'top_tconst' \gset
-- the actor with most credits
SELECT p.nconst AS actor_nconst, p.primaryname AS actor_name
FROM title_person tp JOIN person p ON p.nconst = tp.nconst
WHERE tp.category IN ('actor','actress')
GROUP BY p.nconst, p.primaryname ORDER BY count(*) DESC, p.nconst LIMIT 1 \gset
-- two keywords from the top title (title or plot words, 4+ letters)
SELECT coalesce(min(word), 'the') AS kw1, coalesce(max(word), 'the') AS kw2
FROM (SELECT DISTINCT lower(word) AS word FROM word_index
      WHERE tconst = :'top_tconst' AND field IN ('t','p') AND length(word) >= 4
      ORDER BY 1 LIMIT 2) s \gset
-- a character name and an actor of the top title
SELECT coalesce((regexp_match(tp.characters, '[A-Za-z]{3,}'))[1], 'a') AS chr,
       p.primaryname AS chr_person
FROM title_person tp JOIN person p ON p.nconst = tp.nconst
WHERE tp.tconst = :'top_tconst' AND tp.characters IS NOT NULL
ORDER BY tp.ordering LIMIT 1 \gset

\qecho Example data chosen automatically:
\qecho   top title ........ :top_tconst  :top_title
\qecho   unrated title .... :unrated_tconst  :unrated_title
\qecho   search term ...... :term
\qecho   actor ............ :actor_nconst  :actor_name
\qecho   keywords ......... :kw1 , :kw2
\qecho   character/person . :chr / :chr_person

-- ---------------------------------------------------------------------
-- 1. 1-D.1  Users, bookmarks, notes
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 1. 1-D.1 FRAMEWORK: users, bookmarks, notes
\qecho --- 1.1 register_user (two users) - BEFORE: test users in app_user
SELECT count(*) AS test_users_before FROM app_user WHERE username LIKE 'test\_%';
SELECT register_user('test_alice', 'alice@example.org', 'not-a-real-hash-1') AS alice_id \gset
SELECT register_user('test_bob',   'bob@example.org',   'not-a-real-hash-2') AS bob_id \gset
\qecho AFTER:
SELECT userid, username, email FROM app_user WHERE username LIKE 'test\_%' ORDER BY userid;

\qecho --- 1.2 get_user_for_login
SELECT userid, password_hash FROM get_user_for_login('test_alice');

\qecho --- 1.3 duplicate username must be rejected (error message captured below)
CREATE TEMP TABLE test_errors (test text, error_message text);
DO $$
BEGIN
    PERFORM register_user('test_alice', 'other@example.org', 'x');
    INSERT INTO test_errors VALUES ('duplicate username', 'NO ERROR (unexpected)');
EXCEPTION WHEN OTHERS THEN
    INSERT INTO test_errors VALUES ('duplicate username', SQLERRM);
END $$;
SELECT * FROM test_errors;

\qecho --- 1.4 update_user_email - BEFORE / AFTER
SELECT userid, email FROM app_user WHERE userid = :alice_id;
CALL update_user_email(:alice_id, 'alice.new@example.org');
SELECT userid, email FROM app_user WHERE userid = :alice_id;

\qecho --- 1.5 bookmarks of titles and persons - BEFORE
SELECT * FROM get_title_bookmarks(:alice_id);
SELECT * FROM get_person_bookmarks(:alice_id);
CALL add_title_bookmark(:alice_id, :'top_tconst', 'Must watch');
CALL add_title_bookmark(:alice_id, :'unrated_tconst');
CALL add_person_bookmark(:alice_id, :'actor_nconst', 'Favourite actor');
\qecho AFTER adding:
SELECT * FROM get_title_bookmarks(:alice_id);
SELECT * FROM get_person_bookmarks(:alice_id);
\qecho --- 1.6 changing the note of an existing bookmark, and removing one
CALL add_title_bookmark(:alice_id, :'top_tconst', 'Must watch - updated note');
CALL remove_title_bookmark(:alice_id, :'unrated_tconst');
SELECT * FROM get_title_bookmarks(:alice_id);

-- ---------------------------------------------------------------------
-- 2. 1-D.2  string_search
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 2. 1-D.2 string_search  (search term: :term)
\qecho --- search history of Alice BEFORE
SELECT search_type, search_text FROM get_search_history(:alice_id);
\qecho --- result (first 10 rows) and number of hits
SELECT * FROM string_search(:'term', :alice_id) LIMIT 10;
SELECT count(*) AS number_of_hits FROM string_search(:'term');
\qecho --- search history of Alice AFTER (the search with a user id was stored; the anonymous count search was not)
SELECT search_type, search_text FROM get_search_history(:alice_id);

-- ---------------------------------------------------------------------
-- 3. 1-D.3  rate
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 3. 1-D.3 rate
\qecho --- 3.1 BEFORE: title :top_tconst
SELECT tconst, round(averagerating, 3) AS averagerating, numvotes FROM title WHERE tconst = :'top_tconst';
\qecho rate(Alice, top title, 10)
SELECT round(rate(:alice_id, :'top_tconst', 10), 3) AS new_average;
\qecho rate(Bob, top title, 1)
SELECT round(rate(:bob_id, :'top_tconst', 1), 3) AS new_average;
\qecho AFTER two new votes (numvotes must have grown by 2):
SELECT tconst, round(averagerating, 3) AS averagerating, numvotes FROM title WHERE tconst = :'top_tconst';

\qecho --- 3.2 the same user rates the same title again: old vote is replaced (numvotes unchanged)
\qecho rate(Alice, top title, 4)
SELECT round(rate(:alice_id, :'top_tconst', 4), 3) AS new_average;
SELECT tconst, round(averagerating, 3) AS averagerating, numvotes FROM title WHERE tconst = :'top_tconst';

\qecho --- 3.3 a title without votes: BEFORE / AFTER
SELECT tconst, round(averagerating, 3) AS averagerating, numvotes FROM title WHERE tconst = :'unrated_tconst';
SELECT round(rate(:alice_id, :'unrated_tconst', 7), 3) AS new_average;
SELECT tconst, round(averagerating, 3) AS averagerating, numvotes FROM title WHERE tconst = :'unrated_tconst';

\qecho --- 3.4 rating history of Alice (side effect of rate)
SELECT * FROM get_rating_history(:alice_id);

\qecho --- 3.5 invalid input is rejected: rating 11, unknown user, unknown title
TRUNCATE test_errors;
DO $$
BEGIN
    BEGIN PERFORM rate(1, 'x', 11);
    EXCEPTION WHEN OTHERS THEN INSERT INTO test_errors VALUES ('rating 11', SQLERRM); END;
    BEGIN PERFORM rate(-1, (SELECT tconst FROM title LIMIT 1), 5);
    EXCEPTION WHEN OTHERS THEN INSERT INTO test_errors VALUES ('unknown user', SQLERRM); END;
    BEGIN PERFORM rate((SELECT min(userid) FROM app_user), 'tt-does-not-exist', 5);
    EXCEPTION WHEN OTHERS THEN INSERT INTO test_errors VALUES ('unknown title', SQLERRM); END;
END $$;
SELECT * FROM test_errors;

\qecho --- 3.6 remove_rating: Alice withdraws her rating of the unrated title (back to no votes)
SELECT remove_rating(:alice_id, :'unrated_tconst') AS removed;
SELECT tconst, round(averagerating, 3) AS averagerating, numvotes FROM title WHERE tconst = :'unrated_tconst';

-- ---------------------------------------------------------------------
-- 4. 1-D.4  structured_string_search
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 4. 1-D.4 structured_string_search
\qecho --- 4.1 title contains :term (other fields empty)
SELECT * FROM structured_string_search(:'term', '', '', '', :alice_id) LIMIT 10;
\qecho --- 4.2 character :chr and person :chr_person  (UPPER-CASE input shows case-insensitivity)
SELECT * FROM structured_string_search('', '', upper(:'chr'), upper(:'chr_person'), :alice_id) LIMIT 10;
\qecho --- 4.3 history after the two structured searches
SELECT search_type, search_text FROM get_search_history(:alice_id, 2);

-- ---------------------------------------------------------------------
-- 5. 1-D.5  finding names
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 5. 1-D.5 find_names / names_in_title
SELECT * FROM find_names(:'actor_name', :alice_id) LIMIT 10;
SELECT * FROM names_in_title(:'top_tconst');

-- ---------------------------------------------------------------------
-- 6. 1-D.6  co-players
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 6. 1-D.6 co_players of :actor_name
SELECT * FROM co_players(:'actor_name', 10);

-- ---------------------------------------------------------------------
-- 7. 1-D.7 / 1-D.8  name ratings and popular actors
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 7. 1-D.7 name rating
\qecho --- BEFORE: stored rating of :low_name (listed for the least-voted title :unrated_tconst) and number of rated persons
SELECT * FROM person_rating WHERE nconst = :'low_nconst';
SELECT count(*) AS rated_persons FROM person_rating;
\qecho --- the least-voted title gets a vote of 10, then the name ratings are recalculated
SELECT round(rate(:bob_id, :'unrated_tconst', 10), 3) AS new_average;
CALL refresh_person_ratings();
\qecho --- AFTER
SELECT * FROM person_rating WHERE nconst = :'low_nconst';
SELECT count(*) AS rated_persons FROM person_rating;
\qecho --- the vote is withdrawn again (Bob)
SELECT remove_rating(:bob_id, :'unrated_tconst') AS removed;

\qecho
\qecho ##### 8. 1-D.8 popular_actors_in_title (:top_tconst)
SELECT * FROM popular_actors_in_title(:'top_tconst');

-- ---------------------------------------------------------------------
-- 9. 1-D.9  similar titles
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 9. 1-D.9 similar_titles to :top_tconst
SELECT * FROM similar_titles(:'top_tconst', 10);

-- ---------------------------------------------------------------------
-- 10. 1-D.10  person words
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 10. 1-D.10 person_words of :actor_name
SELECT * FROM person_words(:'actor_name', 10);

-- ---------------------------------------------------------------------
-- 11-13. keyword queries
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 11. 1-D.11 exact_match (all keywords): :kw1 , :kw2
SELECT * FROM exact_match(ARRAY[:'kw1', :'kw2'], :alice_id) LIMIT 10;
\qecho
\qecho ##### 12. 1-D.12 best_match (ranked by number of matching keywords): :kw1 , :kw2 , nonsenseword
SELECT * FROM best_match(ARRAY[:'kw1', :'kw2', 'nonsenseword'], :alice_id) LIMIT 10;
\qecho
\qecho ##### 13. 1-D.13 word_to_words for :kw1 , :kw2
SELECT * FROM word_to_words(ARRAY[:'kw1', :'kw2'], 10);

-- ---------------------------------------------------------------------
-- 14. 1-D.14  weighted index and weighted querying
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 14. 1-D.14 weighted index and weighted_match
\qecho --- BEFORE rebuild
SELECT count(*) AS rows_in_word_weight FROM word_weight;
CALL rebuild_word_weights();
\qecho --- AFTER rebuild
SELECT count(*) AS rows_in_word_weight FROM word_weight;
\qecho --- the 5 highest weights of the top title
SELECT word, weight FROM word_weight WHERE tconst = :'top_tconst' ORDER BY weight DESC, word LIMIT 5;
\qecho --- weighted_match for :kw1 , :kw2
SELECT * FROM weighted_match(ARRAY[:'kw1', :'kw2'], :alice_id, 10);

-- ---------------------------------------------------------------------
-- 15. Full search history of Alice
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 15. search history of Alice after all tests
SELECT search_type, search_text FROM get_search_history(:alice_id, 100) ORDER BY 1, 2;

-- ---------------------------------------------------------------------
-- 16. Cleanup with delete_user: ratings are withdrawn, so title averages
--     go back to the values they had before the tests.
-- ---------------------------------------------------------------------
\qecho
\qecho ##### 16. delete_user (cleanup)
\qecho --- BEFORE
SELECT tconst, round(averagerating, 3) AS averagerating, numvotes FROM title WHERE tconst = :'top_tconst';
SELECT count(*) AS ratings_by_test_users FROM user_rating WHERE userid IN (:alice_id, :bob_id);
CALL delete_user(:alice_id);
CALL delete_user(:bob_id);
\qecho --- AFTER (compare with the first BEFORE in section 3.1)
SELECT tconst, round(averagerating, 3) AS averagerating, numvotes FROM title WHERE tconst = :'top_tconst';
SELECT count(*) AS ratings_by_test_users FROM user_rating WHERE userid IN (:alice_id, :bob_id);
SELECT count(*) AS test_users_left FROM app_user WHERE username LIKE 'test\_%';
CALL refresh_person_ratings();

\qecho
\qecho ======================================================================
\qecho END OF TEST OUTPUT
\qecho ======================================================================
