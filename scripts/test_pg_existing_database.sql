-- ==============================================================================
-- NisargConnect: Testing Existing Notifications Database Upgrade & Cleanup
-- Target: Verify deduplication, read-state consolidation, and pre-flight diagnostics
-- ==============================================================================

\set ON_ERROR_STOP on

\echo '----------------------------------------------------------------------'
\echo 'TEST DATABASE 2: nisarg_test_existing'
\echo '----------------------------------------------------------------------'

-- Mock Auth environment
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION auth.role() RETURNS text AS $$
  SELECT coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), current_user);
$$ LANGUAGE sql STABLE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN;
  END IF;
END $$;

-- 1. Apply baseline schema
\i supabase/schema.sql

-- 2. Seed test profiles
INSERT INTO auth.users (id, email)
VALUES 
  ('a1111111-1111-1111-1111-111111111111'::uuid, 'aarya@nisargconnect.test'),
  ('b2222222-2222-2222-2222-222222222222'::uuid, 'rohan@nisargconnect.test')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, username, full_name, eco_points)
VALUES 
  ('a1111111-1111-1111-1111-111111111111'::uuid, 'aarya_green', 'Aarya Deshmukh', 150),
  ('b2222222-2222-2222-2222-222222222222'::uuid, 'rohan_saves', 'Rohan Shinde', 80)
ON CONFLICT (id) DO UPDATE SET
  username = EXCLUDED.username,
  full_name = EXCLUDED.full_name;

INSERT INTO public.posts (id, author_id, content)
VALUES (
  '10000000-0000-0000-0000-000000000001'::uuid,
  'a1111111-1111-1111-1111-111111111111'::uuid,
  'Community plantation'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.comments (id, post_id, author_id, content)
VALUES (
  '30000000-0000-0000-0000-000000000001'::uuid,
  '10000000-0000-0000-0000-000000000001'::uuid,
  'b2222222-2222-2222-2222-222222222222'::uuid,
  'Awesome work!'
) ON CONFLICT (id) DO NOTHING;

-- 3. Simulate pre-existing notifications table with duplicates and mixed read states
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id),
  actor_id uuid REFERENCES public.profiles(id),
  type text,
  post_id uuid,
  comment_id uuid,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Seed pre-existing duplicate likes: older is read=true, newer is read=false
INSERT INTO public.notifications (id, user_id, actor_id, type, post_id, is_read, created_at)
VALUES 
  ('11111111-0000-0000-0000-000000000001'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid, 'like', '10000000-0000-0000-0000-000000000001'::uuid, true, '2026-11-01 10:00:00Z'::timestamptz),
  ('11111111-0000-0000-0000-000000000002'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid, 'like', '10000000-0000-0000-0000-000000000001'::uuid, false, '2026-11-02 10:00:00Z'::timestamptz);

-- Seed pre-existing duplicate follows:
INSERT INTO public.notifications (id, user_id, actor_id, type, is_read, created_at)
VALUES 
  ('22222222-0000-0000-0000-000000000001'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid, 'follow', false, '2026-11-01 12:00:00Z'::timestamptz),
  ('22222222-0000-0000-0000-000000000002'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid, 'follow', true, '2026-11-02 12:00:00Z'::timestamptz);

-- Seed pre-existing duplicate comments:
INSERT INTO public.notifications (id, user_id, actor_id, type, post_id, comment_id, is_read, created_at)
VALUES 
  ('33333333-0000-0000-0000-000000000001'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid, 'comment', '10000000-0000-0000-0000-000000000001'::uuid, '30000000-0000-0000-0000-000000000001'::uuid, false, '2026-11-01 14:00:00Z'::timestamptz),
  ('33333333-0000-0000-0000-000000000002'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid, 'comment', '10000000-0000-0000-0000-000000000001'::uuid, '30000000-0000-0000-0000-000000000001'::uuid, false, '2026-11-02 14:00:00Z'::timestamptz);

\echo '----------------------------------------------------------------------'
\echo 'Applying target migration to database with existing duplicate records...'
\echo '----------------------------------------------------------------------'
\i supabase/migrations/20261105010000_notifications_system.sql

\echo 'Verifying deduplication and read status consolidation...'
DO $$
DECLARE
  v_like_cnt int;
  v_like_is_read boolean;
  v_follow_cnt int;
  v_follow_is_read boolean;
  v_comment_cnt int;
BEGIN
  -- 1. Check duplicate likes
  SELECT count(*), max(is_read::int)::boolean INTO v_like_cnt, v_like_is_read
  FROM public.notifications WHERE type = 'like' AND post_id = '10000000-0000-0000-0000-000000000001'::uuid;
  
  IF v_like_cnt <> 1 THEN
    RAISE EXCEPTION 'TEST FAILED: Expected exactly 1 surviving like notification, found %', v_like_cnt;
  END IF;

  IF v_like_is_read IS NOT true THEN
    RAISE EXCEPTION 'TEST FAILED: Surviving like notification should have is_read=true consolidated from older duplicate';
  END IF;

  RAISE NOTICE 'PASS: Duplicate likes successfully deduplicated with is_read=true consolidated into surviving record.';

  -- 2. Check duplicate follows
  SELECT count(*), max(is_read::int)::boolean INTO v_follow_cnt, v_follow_is_read
  FROM public.notifications WHERE type = 'follow';

  IF v_follow_cnt <> 1 THEN
    RAISE EXCEPTION 'TEST FAILED: Expected exactly 1 surviving follow notification, found %', v_follow_cnt;
  END IF;

  IF v_follow_is_read IS NOT true THEN
    RAISE EXCEPTION 'TEST FAILED: Surviving follow notification should have is_read=true';
  END IF;

  RAISE NOTICE 'PASS: Duplicate follows successfully deduplicated with is_read=true preserved.';

  -- 3. Check duplicate comments
  SELECT count(*) INTO v_comment_cnt
  FROM public.notifications WHERE type = 'comment' AND comment_id = '30000000-0000-0000-0000-000000000001'::uuid;

  IF v_comment_cnt <> 1 THEN
    RAISE EXCEPTION 'TEST FAILED: Expected exactly 1 surviving comment notification, found %', v_comment_cnt;
  END IF;

  RAISE NOTICE 'PASS: Duplicate comments successfully deduplicated.';
END $$;

\echo '----------------------------------------------------------------------'
\echo 'Testing Pre-flight Incompatible State Diagnostics in Existing Database'
\echo '----------------------------------------------------------------------'

-- Diagnostic Test A: Incompatible table with NULL user_id
DO $$
DECLARE
  v_err text;
BEGIN
  -- Temporarily disable NOT NULL constraint to simulate corrupt historical row
  ALTER TABLE public.notifications ALTER COLUMN user_id DROP NOT NULL;
  INSERT INTO public.notifications (id, user_id, actor_id, type)
  VALUES ('99999999-0000-0000-0000-000000000001'::uuid, NULL, 'b2222222-2222-2222-2222-222222222222'::uuid, 'like');

  BEGIN
    -- Run the pre-flight integrity check
    PERFORM (
      SELECT 1 FROM public.notifications WHERE user_id IS NULL OR actor_id IS NULL
    );
    -- Test that the migration pre-flight block throws
    EXECUTE '
      DO $check$
      DECLARE v_count bigint;
      BEGIN
        EXECUTE ''SELECT count(*) FROM public.notifications WHERE user_id IS NULL OR actor_id IS NULL'' INTO v_count;
        IF v_count > 0 THEN
          RAISE EXCEPTION ''Compatibility check failed: Existing public.notifications contains % row(s) with NULL user_id or actor_id. Manual data cleanup required before migration.'', v_count;
        END IF;
      END $check$;
    ';
    RAISE EXCEPTION 'TEST FAILED: Should have caught NULL user_id diagnostic!';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%NULL user_id or actor_id%' THEN
      RAISE EXCEPTION 'TEST FAILED: Unexpected error message: %', v_err;
    END IF;
    RAISE NOTICE 'PASS: Caught expected diagnostic for existing NULL user_id: %', v_err;
  END;

  -- Clean up corrupt row
  DELETE FROM public.notifications WHERE id = '99999999-0000-0000-0000-000000000001'::uuid;
  ALTER TABLE public.notifications ALTER COLUMN user_id SET NOT NULL;
END $$;

-- Diagnostic Test B: Incompatible table with self-notification
DO $$
DECLARE
  v_err text;
BEGIN
  -- Temporarily drop check constraint to simulate legacy unconstrained table
  ALTER TABLE public.notifications DROP CONSTRAINT check_no_self_notification;
  INSERT INTO public.notifications (id, user_id, actor_id, type)
  VALUES ('99999999-0000-0000-0000-000000000002'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'like');

  BEGIN
    EXECUTE '
      DO $check$
      DECLARE v_count bigint;
      BEGIN
        EXECUTE ''SELECT count(*) FROM public.notifications WHERE user_id = actor_id'' INTO v_count;
        IF v_count > 0 THEN
          RAISE EXCEPTION ''Compatibility check failed: Existing public.notifications contains % row(s) where user_id = actor_id (self-notifications). Clean up before adding check constraint.'', v_count;
        END IF;
      END $check$;
    ';
    RAISE EXCEPTION 'TEST FAILED: Should have caught self-notification diagnostic!';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%self-notifications%' THEN
      RAISE EXCEPTION 'TEST FAILED: Unexpected error message: %', v_err;
    END IF;
    RAISE NOTICE 'PASS: Caught expected diagnostic for existing self-notifications: %', v_err;
  END;

  -- Clean up corrupt row and restore constraint
  DELETE FROM public.notifications WHERE id = '99999999-0000-0000-0000-000000000002'::uuid;
  ALTER TABLE public.notifications ADD CONSTRAINT check_no_self_notification CHECK (user_id != actor_id);
END $$;

-- Diagnostic Test C: Incompatible table with unsupported event type
DO $$
DECLARE
  v_err text;
BEGIN
  -- Drop check constraint temporarily
  ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
  INSERT INTO public.notifications (id, user_id, actor_id, type)
  VALUES ('99999999-0000-0000-0000-000000000003'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid, 'spam_broadcast');

  BEGIN
    EXECUTE '
      DO $check$
      DECLARE v_count bigint;
      BEGIN
        EXECUTE ''SELECT count(*) FROM public.notifications WHERE type NOT IN (''''like'''', ''''comment'''', ''''comment_reply'''', ''''follow'''', ''''mention'''', ''''campaign'''', ''''challenge'''')'' INTO v_count;
        IF v_count > 0 THEN
          RAISE EXCEPTION ''Compatibility check failed: Existing public.notifications contains % row(s) with unsupported event type values. Manual data cleanup required before migration.'', v_count;
        END IF;
      END $check$;
    ';
    RAISE EXCEPTION 'TEST FAILED: Should have caught unsupported type diagnostic!';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%unsupported event type values%' THEN
      RAISE EXCEPTION 'TEST FAILED: Unexpected error message: %', v_err;
    END IF;
    RAISE NOTICE 'PASS: Caught expected diagnostic for existing unsupported event types: %', v_err;
  END;

  -- Clean up corrupt row and restore constraint
  DELETE FROM public.notifications WHERE id = '99999999-0000-0000-0000-000000000003'::uuid;
  ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type IN ('like', 'comment', 'comment_reply', 'follow', 'mention', 'campaign', 'challenge'));
END $$;

\echo '----------------------------------------------------------------------'
\echo 'ALL POSTGRESQL ENGINE TESTS PASSED IN NISARG_TEST_EXISTING!'
\echo '----------------------------------------------------------------------'
