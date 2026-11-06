-- ==============================================================================
-- NisargConnect: Comprehensive PostgreSQL / Supabase Migration Test Suite
-- Target File: supabase/migrations/20261105010000_notifications_system.sql
-- ==============================================================================

\set ON_ERROR_STOP on

\echo '----------------------------------------------------------------------'
\echo 'STEP 0: Mocking Supabase Auth Environment & Roles'
\echo '----------------------------------------------------------------------'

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

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA auth TO postgres;

\echo '----------------------------------------------------------------------'
\echo 'STEP 1: Applying Prerequisite Migrations in Order'
\echo '----------------------------------------------------------------------'

\echo '1.1 Applying supabase/schema.sql...'
\i supabase/schema.sql

\echo '1.2 Seeding required historical eco-action state for stage2 migration...'
-- Seed the historical profile and 3 records expected by 20261103120000 pre-flight guard
INSERT INTO auth.users (id, email)
VALUES ('6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid, 'historical@nisargconnect.test')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, username, full_name, eco_points)
VALUES ('6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid, 'historical_user', 'Historical User', 0)
ON CONFLICT (id) DO UPDATE SET eco_points = 0;

INSERT INTO public.eco_actions (id, user_id, action_type, points_earned, is_verified, created_at)
VALUES 
  ('61ebce63-1202-466f-ad8b-ef61cb6edf34'::uuid, '6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid, 'Active Commute & Emission Reduction', 35, false, '2026-10-18 19:01:27.415928+00'::timestamptz),
  ('9f635fe1-4938-4881-955d-3071b53d2b92'::uuid, '6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid, 'Community Clean Spot Action', 40, false, '2026-10-18 19:01:31.548514+00'::timestamptz),
  ('4e929c16-aa19-48a9-be1a-b0c951a3953e'::uuid, '6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid, 'Planted a tree', 50, false, '2026-10-28 17:17:48.923887+00'::timestamptz)
ON CONFLICT (id) DO NOTHING;

\echo '1.3 Applying supabase/migrations/20261103120000_stage2_secure_eco_actions.sql...'
\i supabase/migrations/20261103120000_stage2_secure_eco_actions.sql

\echo '1.4 Applying supabase/migrations/20261104230000_one_level_comment_replies.sql...'
\i supabase/migrations/20261104230000_one_level_comment_replies.sql

\echo '1.5 Applying supabase/migrations/20261105000000_challenges_and_campaigns.sql...'
\i supabase/migrations/20261105000000_challenges_and_campaigns.sql

\echo '----------------------------------------------------------------------'
\echo 'STEP 2: Applying Target Migration 20261105010000_notifications_system.sql'
\echo '----------------------------------------------------------------------'
\i supabase/migrations/20261105010000_notifications_system.sql

\echo 'Target migration applied successfully!'

\echo '----------------------------------------------------------------------'
\echo 'STEP 3: Seeding Test Users, Profiles and Posts'
\echo '----------------------------------------------------------------------'

-- Create test auth users
INSERT INTO auth.users (id, email)
VALUES 
  ('a1111111-1111-1111-1111-111111111111'::uuid, 'aarya@nisargconnect.test'),
  ('b2222222-2222-2222-2222-222222222222'::uuid, 'rohan@nisargconnect.test'),
  ('c3333333-3333-3333-3333-333333333333'::uuid, 'pune@nisargconnect.test')
ON CONFLICT (id) DO NOTHING;

-- Create test profiles (update username if handle_new_user trigger already inserted defaults)
INSERT INTO public.profiles (id, username, full_name, eco_points)
VALUES 
  ('a1111111-1111-1111-1111-111111111111'::uuid, 'aarya_green', 'Aarya Deshmukh', 150),
  ('b2222222-2222-2222-2222-222222222222'::uuid, 'rohan_saves', 'Rohan Shinde', 80),
  ('c3333333-3333-3333-3333-333333333333'::uuid, 'pune_cleaner', 'Pune Volunteer', 40)
ON CONFLICT (id) DO UPDATE SET 
  username = EXCLUDED.username,
  full_name = EXCLUDED.full_name;

-- Create a post authored by User A (Aarya)
INSERT INTO public.posts (id, author_id, content, category)
VALUES (
  '10000000-0000-0000-0000-000000000001'::uuid,
  'a1111111-1111-1111-1111-111111111111'::uuid,
  'Join us for Vetal Tekdi clean-up this Sunday! Mentioning @rohan_saves for help.',
  'Community Action'
) ON CONFLICT (id) DO NOTHING;

\echo '----------------------------------------------------------------------'
\echo 'STEP 4: Testing Triggers (Likes, Follows, Comments, Replies)'
\echo '----------------------------------------------------------------------'

-- 4.1 Test Like Notification Trigger
\echo '4.1 Testing Like Notification Trigger...'
INSERT INTO public.likes (id, post_id, user_id)
VALUES ('20000000-0000-0000-0000-000000000001'::uuid, '10000000-0000-0000-0000-000000000001'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid);

DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.notifications 
  WHERE type = 'like' AND user_id = 'a1111111-1111-1111-1111-111111111111'::uuid AND actor_id = 'b2222222-2222-2222-2222-222222222222'::uuid;
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'TEST FAILED: Expected 1 like notification for post author, found %', v_cnt;
  END IF;
  RAISE NOTICE 'PASS: Like notification created correctly.';
END $$;

-- 4.2 Test Unlike Notification Trigger
\echo '4.2 Testing Unlike Notification Trigger...'
DELETE FROM public.likes WHERE id = '20000000-0000-0000-0000-000000000001'::uuid;

DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.notifications WHERE type = 'like' AND actor_id = 'b2222222-2222-2222-2222-222222222222'::uuid;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'TEST FAILED: Expected 0 like notifications after unlike, found %', v_cnt;
  END IF;
  RAISE NOTICE 'PASS: Unlike notification cleaned up correctly.';
END $$;

-- 4.3 Test Follow & Unfollow Notification Triggers
\echo '4.3 Testing Follow Notification Trigger...'
INSERT INTO public.follows (follower_id, following_id)
VALUES ('b2222222-2222-2222-2222-222222222222'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid);

DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.notifications 
  WHERE type = 'follow' AND user_id = 'a1111111-1111-1111-1111-111111111111'::uuid AND actor_id = 'b2222222-2222-2222-2222-222222222222'::uuid;
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'TEST FAILED: Expected 1 follow notification, found %', v_cnt;
  END IF;
  RAISE NOTICE 'PASS: Follow notification created correctly.';
END $$;

\echo '4.4 Testing Unfollow Notification Trigger...'
DELETE FROM public.follows 
WHERE follower_id = 'b2222222-2222-2222-2222-222222222222'::uuid AND following_id = 'a1111111-1111-1111-1111-111111111111'::uuid;

DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.notifications WHERE type = 'follow';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'TEST FAILED: Expected 0 follow notifications after unfollow, found %', v_cnt;
  END IF;
  RAISE NOTICE 'PASS: Unfollow notification cleaned up correctly.';
END $$;

-- 4.5 Test Case 1: Top-level comment
\echo '4.5 Testing Case 1: Top-level comment by User B on User A post...'
INSERT INTO public.comments (id, post_id, author_id, content, parent_id)
VALUES (
  '30000000-0000-0000-0000-000000000001'::uuid,
  '10000000-0000-0000-0000-000000000001'::uuid,
  'b2222222-2222-2222-2222-222222222222'::uuid,
  'Count me in! I will bring 5 cloth bags.',
  NULL
);

DO $$
DECLARE
  v_cnt int;
  v_type text;
BEGIN
  SELECT count(*), max(type) INTO v_cnt, v_type FROM public.notifications 
  WHERE post_id = '10000000-0000-0000-0000-000000000001'::uuid AND comment_id = '30000000-0000-0000-0000-000000000001'::uuid;
  IF v_cnt <> 1 OR v_type <> 'comment' THEN
    RAISE EXCEPTION 'TEST FAILED: Expected exactly 1 "comment" notification, found cnt=% type=%', v_cnt, v_type;
  END IF;
  RAISE NOTICE 'PASS: Top-level comment dispatched exactly 1 notification to post author.';
END $$;

-- 4.6 Test Case 2: Reply by User C to User B's comment on User A's post
\echo '4.6 Testing Case 2: Reply by User C to User B on User A post...'
INSERT INTO public.comments (id, post_id, author_id, content, parent_id)
VALUES (
  '30000000-0000-0000-0000-000000000002'::uuid,
  '10000000-0000-0000-0000-000000000001'::uuid,
  'c3333333-3333-3333-3333-333333333333'::uuid,
  'Great Rohan, what time are we assembling?',
  '30000000-0000-0000-0000-000000000001'::uuid
);

DO $$
DECLARE
  v_reply_cnt int;
  v_comm_cnt int;
BEGIN
  -- Parent author (User B) must receive comment_reply
  SELECT count(*) INTO v_reply_cnt FROM public.notifications
  WHERE user_id = 'b2222222-2222-2222-2222-222222222222'::uuid 
    AND actor_id = 'c3333333-3333-3333-3333-333333333333'::uuid
    AND type = 'comment_reply' AND comment_id = '30000000-0000-0000-0000-000000000002'::uuid;

  -- Post author (User A) must receive comment
  SELECT count(*) INTO v_comm_cnt FROM public.notifications
  WHERE user_id = 'a1111111-1111-1111-1111-111111111111'::uuid 
    AND actor_id = 'c3333333-3333-3333-3333-333333333333'::uuid
    AND type = 'comment' AND comment_id = '30000000-0000-0000-0000-000000000002'::uuid;

  IF v_reply_cnt <> 1 OR v_comm_cnt <> 1 THEN
    RAISE EXCEPTION 'TEST FAILED: Case 2 expected 1 comment_reply and 1 comment notification, found reply=% comm=%', v_reply_cnt, v_comm_cnt;
  END IF;
  RAISE NOTICE 'PASS: Case 2 dispatched 2 distinct notifications (parent author: comment_reply, post author: comment).';
END $$;

-- 4.7 Test Case 3: Parent comment author IS post author (User B replies to User A's comment on User A's post)
\echo '4.7 Testing Case 3: Reply to post author comment (User B replies to User A)...'
-- Aarya writes a root comment on her own post
INSERT INTO public.comments (id, post_id, author_id, content, parent_id)
VALUES (
  '30000000-0000-0000-0000-000000000003'::uuid,
  '10000000-0000-0000-0000-000000000001'::uuid,
  'a1111111-1111-1111-1111-111111111111'::uuid,
  'We start at 7:30 AM sharp at the base entrance.',
  NULL
);

-- Rohan replies to Aarya's root comment
INSERT INTO public.comments (id, post_id, author_id, content, parent_id)
VALUES (
  '30000000-0000-0000-0000-000000000004'::uuid,
  '10000000-0000-0000-0000-000000000001'::uuid,
  'b2222222-2222-2222-2222-222222222222'::uuid,
  'Got it Aarya, see you at 7:30 AM.',
  '30000000-0000-0000-0000-000000000003'::uuid
);

DO $$
DECLARE
  v_total_cnt int;
  v_reply_cnt int;
BEGIN
  -- Aarya must receive EXACTLY ONE notification for this reply, with type = 'comment_reply'
  SELECT count(*) INTO v_total_cnt FROM public.notifications
  WHERE comment_id = '30000000-0000-0000-0000-000000000004'::uuid;

  SELECT count(*) INTO v_reply_cnt FROM public.notifications
  WHERE comment_id = '30000000-0000-0000-0000-000000000004'::uuid
    AND user_id = 'a1111111-1111-1111-1111-111111111111'::uuid
    AND type = 'comment_reply';

  IF v_total_cnt <> 1 OR v_reply_cnt <> 1 THEN
    RAISE EXCEPTION 'TEST FAILED: Case 3 expected exactly 1 comment_reply notification, found total=% reply=%', v_total_cnt, v_reply_cnt;
  END IF;
  RAISE NOTICE 'PASS: Case 3 dispatched exactly ONE notification (comment_reply) to post author with zero duplicates.';
END $$;

-- 4.8 Test Case 4: Post author replies to someone else (Aarya replies to Rohan)
\echo '4.8 Testing Case 4: Post author replies to commenter...'
INSERT INTO public.comments (id, post_id, author_id, content, parent_id)
VALUES (
  '30000000-0000-0000-0000-000000000005'::uuid,
  '10000000-0000-0000-0000-000000000001'::uuid,
  'a1111111-1111-1111-1111-111111111111'::uuid,
  'Thanks Rohan, see you there!',
  '30000000-0000-0000-0000-000000000001'::uuid
);

DO $$
DECLARE
  v_rohan_cnt int;
  v_aarya_cnt int;
BEGIN
  SELECT count(*) INTO v_rohan_cnt FROM public.notifications
  WHERE comment_id = '30000000-0000-0000-0000-000000000005'::uuid
    AND user_id = 'b2222222-2222-2222-2222-222222222222'::uuid AND type = 'comment_reply';

  SELECT count(*) INTO v_aarya_cnt FROM public.notifications
  WHERE comment_id = '30000000-0000-0000-0000-000000000005'::uuid
    AND user_id = 'a1111111-1111-1111-1111-111111111111'::uuid;

  IF v_rohan_cnt <> 1 OR v_aarya_cnt <> 0 THEN
    RAISE EXCEPTION 'TEST FAILED: Case 4 expected 1 notification to parent author and 0 to post author, found rohan=% aarya=%', v_rohan_cnt, v_aarya_cnt;
  END IF;
  RAISE NOTICE 'PASS: Case 4 notified parent comment author with 0 self-notifications for post author.';
END $$;

-- 4.9 Test Case 5: Commenter replies to own comment on someone else's post
\echo '4.9 Testing Case 5: User B replies to own comment on User A post...'
INSERT INTO public.comments (id, post_id, author_id, content, parent_id)
VALUES (
  '30000000-0000-0000-0000-000000000006'::uuid,
  '10000000-0000-0000-0000-000000000001'::uuid,
  'b2222222-2222-2222-2222-222222222222'::uuid,
  'Also bringing hand gloves for everyone.',
  '30000000-0000-0000-0000-000000000001'::uuid
);

DO $$
DECLARE
  v_rohan_cnt int;
  v_aarya_cnt int;
BEGIN
  -- Rohan must NOT get self-notification
  SELECT count(*) INTO v_rohan_cnt FROM public.notifications
  WHERE comment_id = '30000000-0000-0000-0000-000000000006'::uuid
    AND user_id = 'b2222222-2222-2222-2222-222222222222'::uuid;

  -- Aarya (post author) must get 1 'comment' notification
  SELECT count(*) INTO v_aarya_cnt FROM public.notifications
  WHERE comment_id = '30000000-0000-0000-0000-000000000006'::uuid
    AND user_id = 'a1111111-1111-1111-1111-111111111111'::uuid AND type = 'comment';

  IF v_rohan_cnt <> 0 OR v_aarya_cnt <> 1 THEN
    RAISE EXCEPTION 'TEST FAILED: Case 5 expected 0 self-notif and 1 post author notif, found rohan=% aarya=%', v_rohan_cnt, v_aarya_cnt;
  END IF;
  RAISE NOTICE 'PASS: Case 5 dispatched exactly 1 notification to post author with 0 self-notifications.';
END $$;

\echo '----------------------------------------------------------------------'
\echo 'STEP 5: Testing Mention RPC & Idempotency'
\echo '----------------------------------------------------------------------'

-- 5.1 Post Mention Creation via create_mention_notification
\echo '5.1 Testing Post Mention RPC...'
DO $$
DECLARE
  v_notif_id uuid;
  v_notif_id2 uuid;
  v_read_status boolean;
BEGIN
  -- Simulate caller session as Aarya
  PERFORM set_config('request.jwt.claim.sub', 'a1111111-1111-1111-1111-111111111111', true);

  -- Call mention RPC for @rohan_saves mentioned in post p1
  v_notif_id := public.create_mention_notification(
    p_post_id := '10000000-0000-0000-0000-000000000001'::uuid,
    p_comment_id := NULL,
    p_mentioned_username := 'rohan_saves'
  );

  IF v_notif_id IS NULL THEN
    RAISE EXCEPTION 'TEST FAILED: create_mention_notification returned NULL for valid post mention';
  END IF;

  -- Verify notification record in database
  SELECT is_read INTO v_read_status FROM public.notifications WHERE id = v_notif_id;
  IF v_read_status IS NOT false THEN
    RAISE EXCEPTION 'TEST FAILED: New mention notification should have is_read = false';
  END IF;

  -- Mark as read
  UPDATE public.notifications SET is_read = true WHERE id = v_notif_id;

  -- Call mention RPC again (idempotency check)
  v_notif_id2 := public.create_mention_notification(
    p_post_id := '10000000-0000-0000-0000-000000000001'::uuid,
    p_comment_id := NULL,
    p_mentioned_username := 'rohan_saves'
  );

  IF v_notif_id2 <> v_notif_id THEN
    RAISE EXCEPTION 'TEST FAILED: Idempotent call returned different id: % vs %', v_notif_id2, v_notif_id;
  END IF;

  -- Verify is_read remained true (not overwritten)
  SELECT is_read INTO v_read_status FROM public.notifications WHERE id = v_notif_id;
  IF v_read_status IS NOT true THEN
    RAISE EXCEPTION 'TEST FAILED: Idempotent call reset is_read to false';
  END IF;

  RAISE NOTICE 'PASS: Post mention RPC created verified notification and proved idempotent.';
END $$;

-- 5.2 Comment Mention Creation via create_mention_notification
\echo '5.2 Testing Comment Mention RPC...'
-- Create a comment by User B containing mention @aarya_green
INSERT INTO public.comments (id, post_id, author_id, content, parent_id)
VALUES (
  '30000000-0000-0000-0000-000000000007'::uuid,
  '10000000-0000-0000-0000-000000000001'::uuid,
  'b2222222-2222-2222-2222-222222222222'::uuid,
  'Thanks @aarya_green for organizing this drive!',
  NULL
);

DO $$
DECLARE
  v_notif_id uuid;
BEGIN
  -- Caller is Rohan (User B)
  PERFORM set_config('request.jwt.claim.sub', 'b2222222-2222-2222-2222-222222222222', true);

  v_notif_id := public.create_mention_notification(
    p_post_id := '10000000-0000-0000-0000-000000000001'::uuid,
    p_comment_id := '30000000-0000-0000-0000-000000000007'::uuid,
    p_mentioned_username := 'aarya_green'
  );

  IF v_notif_id IS NULL THEN
    RAISE EXCEPTION 'TEST FAILED: create_mention_notification returned NULL for valid comment mention';
  END IF;

  RAISE NOTICE 'PASS: Comment mention RPC created verified notification.';
END $$;

\echo '----------------------------------------------------------------------'
\echo 'STEP 6: Testing Security Controls & RLS Isolation'
\echo '----------------------------------------------------------------------'

-- 6.1 Direct INSERT Denial for Authenticated Role
\echo '6.1 Testing Direct Table INSERT denial for authenticated users...'
DO $$
BEGIN
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', 'b2222222-2222-2222-2222-222222222222', true);

  BEGIN
    INSERT INTO public.notifications (user_id, actor_id, type)
    VALUES ('a1111111-1111-1111-1111-111111111111'::uuid, 'b2222222-2222-2222-2222-222222222222'::uuid, 'like');
    RAISE EXCEPTION 'TEST FAILED: Direct INSERT by authenticated user should have failed!';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Direct INSERT by authenticated role was rejected with insufficient_privilege.';
  END;
END $$;

-- 6.2 Self-Notification Check Constraint
\echo '6.2 Testing Self-Notification Check Constraint...'
DO $$
BEGIN
  BEGIN
    INSERT INTO public.notifications (user_id, actor_id, type)
    VALUES ('a1111111-1111-1111-1111-111111111111'::uuid, 'a1111111-1111-1111-1111-111111111111'::uuid, 'like');
    RAISE EXCEPTION 'TEST FAILED: Self-notification insert should have violated check_no_self_notification!';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: Self-notification was rejected with check_violation (check_no_self_notification).';
  END;
END $$;

-- 6.3 Trigger Function RPC Execution Denial
\echo '6.3 Testing Trigger Function direct RPC execution denial...'
DO $$
BEGIN
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.handle_like_notification();
    RAISE EXCEPTION 'TEST FAILED: Direct call to handle_like_notification by authenticated user should have failed!';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: Direct execution of trigger function by authenticated role was rejected with insufficient_privilege.';
  END;
END $$;

-- 6.4 Mention RPC Security Validations
\echo '6.4 Testing Mention RPC security validations...'
DO $$
BEGIN
  -- Caller is Rohan, but attempts to forge mention on Aarya's post
  PERFORM set_config('request.jwt.claim.sub', 'b2222222-2222-2222-2222-222222222222', true);

  -- Forged post mention
  BEGIN
    PERFORM public.create_mention_notification(
      p_post_id := '10000000-0000-0000-0000-000000000001'::uuid,
      p_comment_id := NULL,
      p_mentioned_username := 'pune_cleaner'
    );
    RAISE EXCEPTION 'TEST FAILED: Forged post mention should have been rejected!';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    RAISE NOTICE 'PASS: Forged post mention rejected with 42501 (caller not author).';
  END;

  -- Handle not in content
  PERFORM set_config('request.jwt.claim.sub', 'a1111111-1111-1111-1111-111111111111', true);
  BEGIN
    PERFORM public.create_mention_notification(
      p_post_id := '10000000-0000-0000-0000-000000000001'::uuid,
      p_comment_id := NULL,
      p_mentioned_username := 'pune_cleaner'
    );
    RAISE EXCEPTION 'TEST FAILED: Mentioning handle not in text should have failed!';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    RAISE NOTICE 'PASS: Mentioning handle not in content rejected with P0001.';
  END;

  -- Regex metacharacters rejection
  IF public.create_mention_notification('10000000-0000-0000-0000-000000000001'::uuid, NULL, 'user.*') IS NOT NULL THEN
    RAISE EXCEPTION 'TEST FAILED: Metacharacter mention should return NULL!';
  END IF;
  RAISE NOTICE 'PASS: Malformed handle with regex metacharacters returned NULL.';

  -- Self-mention rejection
  IF public.create_mention_notification('10000000-0000-0000-0000-000000000001'::uuid, NULL, 'aarya_green') IS NOT NULL THEN
    RAISE EXCEPTION 'TEST FAILED: Self-mention should return NULL!';
  END IF;
  RAISE NOTICE 'PASS: Self-mention returned NULL.';
END $$;

-- 6.5 RLS Data Isolation: SELECT, UPDATE, DELETE
\echo '6.5 Testing RLS Data Isolation...'
DO $$
DECLARE
  v_visible_count int;
  v_update_count int;
  v_delete_count int;
BEGIN
  -- Authenticate as User B (Rohan)
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', 'b2222222-2222-2222-2222-222222222222', true);

  -- 1. SELECT isolation: Rohan should ONLY see rows where user_id = Rohan
  SELECT count(*) INTO v_visible_count FROM public.notifications;
  IF EXISTS (SELECT 1 FROM public.notifications WHERE user_id <> 'b2222222-2222-2222-2222-222222222222'::uuid) THEN
    RAISE EXCEPTION 'TEST FAILED: RLS leaked other users notifications to Rohan!';
  END IF;
  RAISE NOTICE 'PASS: RLS strictly limits SELECT to own notifications (visible rows: %).', v_visible_count;

  -- 2. UPDATE isolation: Rohan tries to mark Aarya notifications as read
  UPDATE public.notifications SET is_read = true WHERE user_id = 'a1111111-1111-1111-1111-111111111111'::uuid;
  GET DIAGNOSTICS v_update_count = ROW_COUNT;
  IF v_update_count <> 0 THEN
    RAISE EXCEPTION 'TEST FAILED: RLS permitted updating another user notification (updated % rows)', v_update_count;
  END IF;
  RAISE NOTICE 'PASS: RLS prevented unauthorized UPDATE on other users notifications.';

  -- 3. DELETE isolation: Rohan tries to delete Aarya notifications
  DELETE FROM public.notifications WHERE user_id = 'a1111111-1111-1111-1111-111111111111'::uuid;
  GET DIAGNOSTICS v_delete_count = ROW_COUNT;
  IF v_delete_count <> 0 THEN
    RAISE EXCEPTION 'TEST FAILED: RLS permitted deleting another user notification (deleted % rows)', v_delete_count;
  END IF;
  RAISE NOTICE 'PASS: RLS prevented unauthorized DELETE on other users notifications.';
END $$;

\echo '----------------------------------------------------------------------'
\echo 'STEP 7: Testing Migration Rerun Safety (Idempotency)'
\echo '----------------------------------------------------------------------'
\echo 'Rerunning supabase/migrations/20261105010000_notifications_system.sql on live schema...'
\i supabase/migrations/20261105010000_notifications_system.sql
\echo 'PASS: Rerunning migration on already-migrated database succeeded with 0 errors.'

\echo '----------------------------------------------------------------------'
\echo 'ALL POSTGRESQL ENGINE TESTS PASSED IN NISARG_TEST_CLEAN!'
\echo '----------------------------------------------------------------------'
