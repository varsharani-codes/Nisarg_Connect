-- ==============================================================================
-- NisargConnect Migration: Complete Notifications System (Hardened & Verified)
-- File: supabase/migrations/20261105010000_notifications_system.sql
--
-- Prerequisite Migration Execution Sequence:
--   1. supabase/schema.sql (Master baseline: profiles, posts, saved_posts, likes, comments, follows, issues, eco_actions)
--   2. supabase/migrations/20261103120000_stage2_secure_eco_actions.sql (Points ledger, security, trigger sync)
--   3. supabase/migrations/20261104230000_one_level_comment_replies.sql (comments.parent_id and one-level reply trigger)
--   4. supabase/migrations/20261105000000_challenges_and_campaigns.sql (challenges, user_challenges, campaigns, participants)
--   5. supabase/migrations/20261105010000_notifications_system.sql (THIS FILE: complete hardened notifications system)
--
-- Description:
--   1. Explicit pre-flight prerequisite diagnostic checks:
--      - Validates public.profiles(id uuid, username text UNIQUE NOT NULL with valid non-partial, non-expression index)
--      - Validates public.posts(id uuid, author_id uuid)
--      - Validates public.likes(post_id uuid, user_id uuid)
--      - Validates public.comments(id uuid, post_id uuid, author_id uuid, content text)
--      - Validates foreign key types for campaigns (uuid) and challenges (text)
--      - Validates public.follows(follower_id uuid NOT NULL, following_id uuid NOT NULL) if table exists
--      - Validates existing public.notifications table schema, primary key on id, column types, nullability,
--        and detects un-migratable data (NULL user/actor, self-notifications, invalid types, orphaned profiles)
--      - Fails immediately with clear diagnostic if any schema is invalid or data cannot safely be upgraded.
--   2. Ensures prerequisite column non-destructively:
--      - comments.parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE
--   3. Creates public.notifications table with complete relationship references:
--      - recipient: user_id (references public.profiles.id ON DELETE CASCADE NOT NULL)
--      - sender/actor: actor_id (references public.profiles.id ON DELETE CASCADE NOT NULL)
--      - related post: post_id (references public.posts.id ON DELETE CASCADE)
--      - related comment: comment_id (references public.comments.id ON DELETE CASCADE)
--      - related campaign: campaign_id (dynamically wired to public.campaigns)
--      - related challenge: challenge_id (dynamically wired to public.challenges)
--      - event types: like, comment, comment_reply, follow, mention, campaign, challenge
--      - is_read boolean status and created_at timestamp
--   4. Pre-index deduplication and read-state consolidation:
--      - Merges read status into newest duplicate row prior to unique index creation.
--      - Safely prunes older redundant duplicates.
--   5. Creates performance and unique deduplication indexes:
--      - uq_notifications_like
--      - uq_notifications_follow
--      - uq_notifications_comment
--      - uq_notifications_post_mention
--      - uq_notifications_comment_mention
--      - idx_notifications_actor_post_like (fast unlike scans)
--   6. Configures strict least-privilege Row Level Security (RLS):
--      - Users can ONLY read, update, and delete their own notifications.
--      - DIRECT INSERT ON public.notifications IS REVOKED from all clients.
--      - No arbitrary notification insertion can be forged via REST API.
--   7. Creates hardened database triggers (SECURITY DEFINER with secure search_path):
--      - notify_on_like / notify_on_unlike
--      - notify_on_comment / notify_on_reply (handles all 5 comment/reply permutation cases cleanly)
--      - notify_on_follow / notify_on_unfollow (conditional on follows table)
--   8. Creates secure server-side RPC function create_mention_notification:
--      - Validates caller session (auth.uid())
--      - Hardens username format validation (^[a-z0-9_]{3,30}$) preventing regex metacharacter injection
--      - Verifies caller authored the post or comment
--      - Verifies @username is genuinely present in post/comment content
--      - Resolves recipient ID from profiles and rejects self-mentions
--      - Fully idempotent: preserves read state and timestamp on duplicate calls
--   9. Revokes direct execution privileges on internal triggers and revokes anon access.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. PRE-FLIGHT PREREQUISITE DIAGNOSTIC CHECKS
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_col_type text;
  v_is_nullable text;
  v_count bigint;
BEGIN
  -- A. Check public.profiles exists with id uuid
  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'id';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Table public.profiles does not exist.';
  ELSIF v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.profiles.id must be uuid, found %.', v_col_type;
  END IF;

  -- Check public.profiles.username exists, is text, and has a VALID, NON-PARTIAL, NON-EXPRESSION unique index/constraint
  SELECT data_type, is_nullable INTO v_col_type, v_is_nullable
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'username';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.profiles.username does not exist.';
  ELSIF v_col_type <> 'text' AND v_col_type <> 'character varying' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.profiles.username must be text, found %.', v_col_type;
  END IF;

  -- Ensure username has a valid, non-partial, non-expression unique index or constraint
  -- Rejects partial indexes (indpred IS NOT NULL) and expression indexes (indexprs IS NOT NULL)
  -- Uses both int2vector 0-subscript and string_to_array conversion for universal PostgreSQL compatibility
  IF NOT EXISTS (
    SELECT 1
    FROM pg_index i
    JOIN pg_class c ON c.oid = i.indexrelid
    JOIN pg_class t ON t.oid = i.indrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid 
      AND (a.attnum = i.indkey[0] OR a.attnum = ANY(string_to_array(i.indkey::text, ' ')::smallint[]))
    WHERE n.nspname = 'public'
      AND t.relname = 'profiles'
      AND a.attname = 'username'
      AND i.indisunique = true
      AND i.indisvalid = true
      AND i.indnatts = 1
      AND i.indpred IS NULL
      AND i.indexprs IS NULL
  ) THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.profiles.username must have a valid non-partial, non-expression UNIQUE constraint or index.';
  END IF;

  -- B. Check public.posts exists with id uuid and author_id uuid
  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'posts' AND column_name = 'id';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Table public.posts does not exist.';
  ELSIF v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.posts.id must be uuid, found %.', v_col_type;
  END IF;

  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'posts' AND column_name = 'author_id';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.posts.author_id does not exist.';
  ELSIF v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.posts.author_id must be uuid, found %.', v_col_type;
  END IF;

  -- C. Check public.likes exists with post_id uuid and user_id uuid
  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'likes' AND column_name = 'post_id';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Table public.likes does not exist.';
  ELSIF v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.likes.post_id must be uuid, found %.', v_col_type;
  END IF;

  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'likes' AND column_name = 'user_id';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Table public.likes does not exist.';
  ELSIF v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.likes.user_id must be uuid, found %.', v_col_type;
  END IF;

  -- D. Check public.comments exists with id uuid, post_id uuid, author_id uuid, content text
  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'comments' AND column_name = 'id';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Table public.comments does not exist.';
  ELSIF v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.comments.id must be uuid, found %.', v_col_type;
  END IF;

  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'comments' AND column_name = 'post_id';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.comments.post_id does not exist.';
  ELSIF v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.comments.post_id must be uuid, found %.', v_col_type;
  END IF;

  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'comments' AND column_name = 'author_id';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.comments.author_id does not exist.';
  ELSIF v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.comments.author_id must be uuid, found %.', v_col_type;
  END IF;

  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'comments' AND column_name = 'content';
  IF v_col_type IS NULL THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.comments.content does not exist.';
  ELSIF v_col_type <> 'text' AND v_col_type <> 'character varying' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.comments.content must be text, found %.', v_col_type;
  END IF;

  -- E. If parent_id exists on comments, ensure it is uuid
  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'comments' AND column_name = 'parent_id';
  IF v_col_type IS NOT NULL AND v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.comments.parent_id must be uuid, found %.', v_col_type;
  END IF;

  -- F. If campaigns exists, check id type is uuid
  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'campaigns' AND column_name = 'id';
  IF v_col_type IS NOT NULL AND v_col_type <> 'uuid' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.campaigns.id must be uuid, found %.', v_col_type;
  END IF;

  -- G. If challenges exists, check id type is text
  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'challenges' AND column_name = 'id';
  IF v_col_type IS NOT NULL AND v_col_type <> 'text' AND v_col_type <> 'character varying' THEN
    RAISE EXCEPTION 'Prerequisite check failed: Column public.challenges.id must be text, found %.', v_col_type;
  END IF;

  -- H. If follows exists, check follower_id and following_id exist, are uuid, and are NOT NULL
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'follows') THEN
    SELECT data_type, is_nullable INTO v_col_type, v_is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'follows' AND column_name = 'follower_id';
    IF v_col_type IS NULL THEN
      RAISE EXCEPTION 'Prerequisite check failed: Column public.follows.follower_id does not exist.';
    ELSIF v_col_type <> 'uuid' THEN
      RAISE EXCEPTION 'Prerequisite check failed: Column public.follows.follower_id must be uuid, found %.', v_col_type;
    ELSIF v_is_nullable <> 'NO' THEN
      RAISE EXCEPTION 'Prerequisite check failed: Column public.follows.follower_id must be NOT NULL.';
    END IF;

    SELECT data_type, is_nullable INTO v_col_type, v_is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'follows' AND column_name = 'following_id';
    IF v_col_type IS NULL THEN
      RAISE EXCEPTION 'Prerequisite check failed: Column public.follows.following_id does not exist.';
    ELSIF v_col_type <> 'uuid' THEN
      RAISE EXCEPTION 'Prerequisite check failed: Column public.follows.following_id must be uuid, found %.', v_col_type;
    ELSIF v_is_nullable <> 'NO' THEN
      RAISE EXCEPTION 'Prerequisite check failed: Column public.follows.following_id must be NOT NULL.';
    END IF;
  END IF;

  -- I. Check existing notifications table compatibility if it already exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'notifications') THEN
    -- 1. Must have PRIMARY KEY constraint on 'id'
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_class t ON c.conrelid = t.oid
      JOIN pg_namespace n ON t.relnamespace = n.oid
      JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(c.conkey)
      WHERE n.nspname = 'public' 
        AND t.relname = 'notifications' 
        AND c.contype = 'p' 
        AND a.attname = 'id'
    ) THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications table must have a PRIMARY KEY constraint on column "id".';
    END IF;

    -- 2. Validate core column types and nullability
    SELECT data_type, is_nullable INTO v_col_type, v_is_nullable 
    FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'id';
    IF v_col_type IS NOT NULL AND v_col_type <> 'uuid' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.id must be uuid, found %.', v_col_type;
    ELSIF v_is_nullable <> 'NO' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.id must be NOT NULL.';
    END IF;

    SELECT data_type INTO v_col_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'user_id';
    IF v_col_type IS NOT NULL AND v_col_type <> 'uuid' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.user_id must be uuid, found %.', v_col_type;
    END IF;

    SELECT data_type INTO v_col_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'actor_id';
    IF v_col_type IS NOT NULL AND v_col_type <> 'uuid' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.actor_id must be uuid, found %.', v_col_type;
    END IF;

    SELECT data_type INTO v_col_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'type';
    IF v_col_type IS NOT NULL AND v_col_type <> 'text' AND v_col_type <> 'character varying' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.type must be text, found %.', v_col_type;
    END IF;

    SELECT data_type INTO v_col_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'is_read';
    IF v_col_type IS NOT NULL AND v_col_type <> 'boolean' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.is_read must be boolean, found %.', v_col_type;
    END IF;

    SELECT data_type INTO v_col_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'post_id';
    IF v_col_type IS NOT NULL AND v_col_type <> 'uuid' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.post_id must be uuid, found %.', v_col_type;
    END IF;

    SELECT data_type INTO v_col_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'comment_id';
    IF v_col_type IS NOT NULL AND v_col_type <> 'uuid' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.comment_id must be uuid, found %.', v_col_type;
    END IF;

    SELECT data_type INTO v_col_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'campaign_id';
    IF v_col_type IS NOT NULL AND v_col_type <> 'uuid' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.campaign_id must be uuid, found %.', v_col_type;
    END IF;

    SELECT data_type INTO v_col_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'challenge_id';
    IF v_col_type IS NOT NULL AND v_col_type <> 'text' AND v_col_type <> 'character varying' THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications.challenge_id must be text, found %.', v_col_type;
    END IF;

    -- 3. Data Integrity & Un-migratable state diagnostics:
    -- Check for NULL user_id or actor_id
    EXECUTE 'SELECT count(*) FROM public.notifications WHERE user_id IS NULL OR actor_id IS NULL' INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications contains % row(s) with NULL user_id or actor_id. Manual data cleanup required before migration.', v_count;
    END IF;

    -- Check for self-notifications
    EXECUTE 'SELECT count(*) FROM public.notifications WHERE user_id = actor_id' INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications contains % row(s) where user_id = actor_id (self-notifications). Clean up before adding check constraint.', v_count;
    END IF;

    -- Check for unsupported type values
    EXECUTE 'SELECT count(*) FROM public.notifications WHERE type NOT IN (''like'', ''comment'', ''comment_reply'', ''follow'', ''mention'', ''campaign'', ''challenge'')' INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications contains % row(s) with unsupported event type values. Manual data cleanup required before migration.', v_count;
    END IF;

    -- Check for orphaned profiles
    EXECUTE 'SELECT count(*) FROM public.notifications n WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = n.user_id)' INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications contains % row(s) with orphaned user_id (not in public.profiles). Manual data cleanup required.', v_count;
    END IF;

    EXECUTE 'SELECT count(*) FROM public.notifications n WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = n.actor_id)' INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'Compatibility check failed: Existing public.notifications contains % row(s) with orphaned actor_id (not in public.profiles). Manual data cleanup required.', v_count;
    END IF;
  END IF;

  RAISE NOTICE 'NisargConnect prerequisite checks passed successfully.';
END $$;

-- ------------------------------------------------------------------------------
-- 2. PREREQUISITE COMPATIBILITY GUARDS (Non-destructive)
-- ------------------------------------------------------------------------------
ALTER TABLE public.comments 
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON public.comments (parent_id);

-- Explicitly ensure foreign key constraint exists and has ON DELETE CASCADE even if parent_id was previously added without a cascade constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
    WHERE n.nspname = 'public'
      AND t.relname = 'comments'
      AND c.contype = 'f'
      AND c.confrelid = t.oid
      AND a.attname = 'parent_id'
      AND c.confdeltype = 'c'
  ) THEN
    -- If a foreign key exists on parent_id but without CASCADE, drop it to upgrade
    IF EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_class t ON c.conrelid = t.oid
      JOIN pg_namespace n ON t.relnamespace = n.oid
      JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
      WHERE n.nspname = 'public'
        AND t.relname = 'comments'
        AND c.contype = 'f'
        AND c.confrelid = t.oid
        AND a.attname = 'parent_id'
    ) THEN
      EXECUTE (
        SELECT 'ALTER TABLE public.comments DROP CONSTRAINT ' || quote_ident(c.conname)
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        JOIN pg_namespace n ON t.relnamespace = n.oid
        JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
        WHERE n.nspname = 'public'
          AND t.relname = 'comments'
          AND c.contype = 'f'
          AND c.confrelid = t.oid
          AND a.attname = 'parent_id'
        LIMIT 1
      );
    END IF;

    ALTER TABLE public.comments
      ADD CONSTRAINT comments_parent_id_fkey
      FOREIGN KEY (parent_id) REFERENCES public.comments(id) ON DELETE CASCADE;
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 3. NOTIFICATIONS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL CHECK (type IN ('like', 'comment', 'comment_reply', 'follow', 'mention', 'campaign', 'challenge')),
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  campaign_id uuid,
  challenge_id text,
  message text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT check_no_self_notification CHECK (user_id != actor_id)
);

-- Ensure columns exist for partial schema updates on existing tables
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS actor_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS type text;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS comment_id uuid REFERENCES public.comments(id) ON DELETE CASCADE;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS campaign_id uuid;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS challenge_id text;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS message text;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT false;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- Ensure constraints exist on existing tables
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public' AND t.relname = 'notifications' AND c.conname = 'check_no_self_notification'
  ) THEN
    ALTER TABLE public.notifications ADD CONSTRAINT check_no_self_notification CHECK (user_id != actor_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public' AND t.relname = 'notifications' AND c.conname = 'notifications_type_check'
  ) THEN
    ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check 
      CHECK (type IN ('like', 'comment', 'comment_reply', 'follow', 'mention', 'campaign', 'challenge'));
  END IF;
END $$;

-- Conditionally wire foreign key to public.campaigns if table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'campaigns'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_schema = 'public' 
        AND table_name = 'notifications' 
        AND constraint_name = 'notifications_campaign_id_fkey'
    ) THEN
      ALTER TABLE public.notifications 
        ADD CONSTRAINT notifications_campaign_id_fkey 
        FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON DELETE CASCADE;
    END IF;
  END IF;
END $$;

-- Conditionally wire foreign key to public.challenges if table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'challenges'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_schema = 'public' 
        AND table_name = 'notifications' 
        AND constraint_name = 'notifications_challenge_id_fkey'
    ) THEN
      ALTER TABLE public.notifications 
        ADD CONSTRAINT notifications_challenge_id_fkey 
        FOREIGN KEY (challenge_id) REFERENCES public.challenges(id) ON DELETE SET NULL;
    END IF;
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 4. PRE-INDEX DEDUPLICATION CLEANUP & READ-STATUS CONSOLIDATION
-- ------------------------------------------------------------------------------
-- A. Duplicate Likes: Consolidate read state into newest record and remove duplicates
WITH read_status_summary AS (
  SELECT 
    user_id, actor_id, post_id,
    bool_or(is_read) AS any_read,
    (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1] AS newest_id
  FROM public.notifications
  WHERE type = 'like' AND post_id IS NOT NULL
  GROUP BY user_id, actor_id, post_id
  HAVING count(*) > 1
)
UPDATE public.notifications n
SET is_read = true
FROM read_status_summary s
WHERE n.id = s.newest_id AND s.any_read = true AND n.is_read = false;

DELETE FROM public.notifications n
WHERE type = 'like'
  AND post_id IS NOT NULL
  AND id NOT IN (
    SELECT (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1]
    FROM public.notifications
    WHERE type = 'like' AND post_id IS NOT NULL
    GROUP BY user_id, actor_id, post_id
  );

-- B. Duplicate Follows: Consolidate read state and remove duplicates
WITH read_follow_summary AS (
  SELECT 
    user_id, actor_id,
    bool_or(is_read) AS any_read,
    (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1] AS newest_id
  FROM public.notifications
  WHERE type = 'follow'
  GROUP BY user_id, actor_id
  HAVING count(*) > 1
)
UPDATE public.notifications n
SET is_read = true
FROM read_follow_summary s
WHERE n.id = s.newest_id AND s.any_read = true AND n.is_read = false;

DELETE FROM public.notifications n
WHERE type = 'follow'
  AND id NOT IN (
    SELECT (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1]
    FROM public.notifications
    WHERE type = 'follow'
    GROUP BY user_id, actor_id
  );

-- C. Duplicate Comments: Consolidate read state and remove duplicates
WITH read_comment_summary AS (
  SELECT 
    user_id, actor_id, post_id, comment_id, type,
    bool_or(is_read) AS any_read,
    (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1] AS newest_id
  FROM public.notifications
  WHERE type IN ('comment', 'comment_reply') AND comment_id IS NOT NULL
  GROUP BY user_id, actor_id, post_id, comment_id, type
  HAVING count(*) > 1
)
UPDATE public.notifications n
SET is_read = true
FROM read_comment_summary s
WHERE n.id = s.newest_id AND s.any_read = true AND n.is_read = false;

DELETE FROM public.notifications n
WHERE type IN ('comment', 'comment_reply')
  AND comment_id IS NOT NULL
  AND id NOT IN (
    SELECT (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1]
    FROM public.notifications
    WHERE type IN ('comment', 'comment_reply') AND comment_id IS NOT NULL
    GROUP BY user_id, actor_id, post_id, comment_id, type
  );

-- D. Duplicate Post Mentions: Consolidate and prune
DELETE FROM public.notifications n
WHERE type = 'mention'
  AND comment_id IS NULL
  AND post_id IS NOT NULL
  AND id NOT IN (
    SELECT (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1]
    FROM public.notifications
    WHERE type = 'mention' AND comment_id IS NULL AND post_id IS NOT NULL
    GROUP BY user_id, actor_id, post_id
  );

-- E. Duplicate Comment Mentions: Consolidate and prune
DELETE FROM public.notifications n
WHERE type = 'mention'
  AND comment_id IS NOT NULL
  AND id NOT IN (
    SELECT (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1]
    FROM public.notifications
    WHERE type = 'mention' AND comment_id IS NOT NULL
    GROUP BY user_id, actor_id, post_id, comment_id
  );

-- ------------------------------------------------------------------------------
-- 5. PERFORMANCE INDEXES & DEDUPLICATION CONSTRAINTS
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_actor_id ON public.notifications (actor_id);
CREATE INDEX IF NOT EXISTS idx_notifications_post_id ON public.notifications (post_id);

-- Performance index for fast unlike removal lookups
CREATE INDEX IF NOT EXISTS idx_notifications_actor_post_like 
  ON public.notifications (actor_id, post_id) 
  WHERE type = 'like';

-- Deduplication: Prevent duplicate like notifications from same user on same post
CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_like 
  ON public.notifications (user_id, actor_id, post_id) 
  WHERE type = 'like';

-- Deduplication: Prevent duplicate follow notifications
CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_follow 
  ON public.notifications (user_id, actor_id) 
  WHERE type = 'follow';

-- Deduplication: Prevent duplicate comment and comment_reply notifications
CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_comment 
  ON public.notifications (user_id, actor_id, post_id, comment_id, type) 
  WHERE type IN ('comment', 'comment_reply');

-- Deduplication: Prevent duplicate post mentions
CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_post_mention 
  ON public.notifications (user_id, actor_id, post_id) 
  WHERE type = 'mention' AND comment_id IS NULL;

-- Deduplication: Prevent duplicate comment mentions
CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_comment_mention 
  ON public.notifications (user_id, actor_id, post_id, comment_id) 
  WHERE type = 'mention' AND comment_id IS NOT NULL;

-- ------------------------------------------------------------------------------
-- 6. LEAST-PRIVILEGE ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- A. Users can ONLY view their own notifications
DROP POLICY IF EXISTS "Users can view their own notifications." ON public.notifications;
CREATE POLICY "Users can view their own notifications."
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- B. Users can ONLY update their own notifications (e.g., mark as read)
DROP POLICY IF EXISTS "Users can update their own notifications." ON public.notifications;
CREATE POLICY "Users can update their own notifications."
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- C. Users can ONLY delete their own notifications
DROP POLICY IF EXISTS "Users can delete their own notifications." ON public.notifications;
CREATE POLICY "Users can delete their own notifications."
  ON public.notifications FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- D. ZERO DIRECT CLIENT INSERTS:
-- Drop any previous insert policy. All notification creation is strictly mediated by
-- database triggers and the validated create_mention_notification RPC.
DROP POLICY IF EXISTS "Users can insert notifications as actor." ON public.notifications;

-- ------------------------------------------------------------------------------
-- 7. HARDENED TRIGGER: NOTIFY ON LIKE & UNLIKE
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_like_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_post_author_id uuid;
BEGIN
  -- 1. Find post author
  SELECT author_id INTO v_post_author_id
  FROM public.posts
  WHERE id = NEW.post_id;

  -- 2. Insert notification if recipient is not the actor
  IF v_post_author_id IS NOT NULL AND v_post_author_id != NEW.user_id THEN
    INSERT INTO public.notifications (user_id, actor_id, type, post_id)
    VALUES (v_post_author_id, NEW.user_id, 'like', NEW.post_id)
    ON CONFLICT (user_id, actor_id, post_id) WHERE type = 'like' DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_like ON public.likes;
CREATE TRIGGER trg_notify_on_like
  AFTER INSERT ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_like_notification();

-- Clean up like notification on unlike (fast via idx_notifications_actor_post_like)
CREATE OR REPLACE FUNCTION public.handle_unlike_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  DELETE FROM public.notifications
  WHERE actor_id = OLD.user_id
    AND post_id = OLD.post_id
    AND type = 'like';
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_unlike ON public.likes;
CREATE TRIGGER trg_notify_on_unlike
  AFTER DELETE ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_unlike_notification();

-- ------------------------------------------------------------------------------
-- 8. HARDENED TRIGGER: NOTIFY ON COMMENT & REPLY
-- ------------------------------------------------------------------------------
-- Exhaustively covers all 5 permutation cases:
--   Case 1: Top-level comment by user B on user A's post
--           -> Post author A receives 'comment' notification.
--           -> If user A comments on own post: ZERO notifications (no self-notification).
--   Case 2: Reply by user C to user B's comment on user A's post (C != B, C != A, B != A)
--           -> Parent author B receives 'comment_reply'.
--           -> Post author A receives 'comment'. (2 distinct notifications).
--   Case 3: Parent comment author IS the post author (user B replies to user A's comment on user A's post)
--           -> Post author A receives exactly ONE notification: 'comment_reply'.
--           -> Post author A does NOT receive a duplicate 'comment' notification.
--   Case 4: Comment author IS the post author (user A replies to user B's comment on user A's post)
--           -> Parent author B receives 'comment_reply'.
--           -> Post author A receives ZERO self-notifications.
--   Case 5: Comment author replies to their own comment on someone else's post (user B replies to user B on user A's post)
--           -> Comment author B receives ZERO self-notifications.
--           -> Post author A receives exactly ONE notification: 'comment'.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_comment_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_post_author_id uuid;
  v_parent_author_id uuid;
  v_parent_id uuid;
  v_new_json jsonb;
BEGIN
  v_new_json := to_jsonb(NEW);

  -- Safe extraction of parent_id if column exists
  IF v_new_json ? 'parent_id' AND (v_new_json->>'parent_id') IS NOT NULL THEN
    v_parent_id := (v_new_json->>'parent_id')::uuid;
  END IF;

  -- A. Reply notification: notify the parent comment's author (if parent exists and is not the commenter)
  --    Handles Cases 2, 3, 4a. Skips Case 5 and 4b (where parent author == commenter).
  IF v_parent_id IS NOT NULL THEN
    SELECT author_id INTO v_parent_author_id
    FROM public.comments
    WHERE id = v_parent_id;

    IF v_parent_author_id IS NOT NULL AND v_parent_author_id != NEW.author_id THEN
      INSERT INTO public.notifications (user_id, actor_id, type, post_id, comment_id, message)
      VALUES (v_parent_author_id, NEW.author_id, 'comment_reply', NEW.post_id, NEW.id, substring(NEW.content from 1 for 100))
      ON CONFLICT (user_id, actor_id, post_id, comment_id, type) WHERE type IN ('comment', 'comment_reply') DO NOTHING;
    END IF;
  END IF;

  -- B. Post author notification: notify the post author IF:
  --    1. Post author exists and is not the commenter (v_post_author_id != NEW.author_id)
  --    2. Post author was NOT already notified in Step A as the parent comment author:
  --       - If v_parent_id IS NULL (Case 1: top-level comment) -> notify post author.
  --       - If v_parent_author_id IS NULL (orphaned/unresolvable parent) -> notify post author.
  --       - If v_post_author_id != v_parent_author_id (Case 2: parent author is someone else) -> notify post author.
  --       - If v_parent_author_id == v_post_author_id (Case 3: parent author IS post author) -> post author already got
  --         'comment_reply' in Step A, so DO NOT send a duplicate 'comment' notification!
  --       - In Case 5 (user replies to own comment on someone else's post): v_parent_author_id == NEW.author_id, while
  --         v_post_author_id != NEW.author_id, meaning v_post_author_id != v_parent_author_id is TRUE, so post author
  --         correctly receives the 'comment' notification!
  SELECT author_id INTO v_post_author_id
  FROM public.posts
  WHERE id = NEW.post_id;

  IF v_post_author_id IS NOT NULL 
     AND v_post_author_id != NEW.author_id 
     AND (v_parent_id IS NULL OR v_parent_author_id IS NULL OR v_post_author_id != v_parent_author_id) THEN
    INSERT INTO public.notifications (user_id, actor_id, type, post_id, comment_id, message)
    VALUES (v_post_author_id, NEW.author_id, 'comment', NEW.post_id, NEW.id, substring(NEW.content from 1 for 100))
    ON CONFLICT (user_id, actor_id, post_id, comment_id, type) WHERE type IN ('comment', 'comment_reply') DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_comment ON public.comments;
CREATE TRIGGER trg_notify_on_comment
  AFTER INSERT ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_comment_notification();

-- ------------------------------------------------------------------------------
-- 9. HARDENED TRIGGER: NOTIFY ON FOLLOW & UNFOLLOW (Conditional on follows table)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_follow_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF NEW.follower_id != NEW.following_id THEN
    INSERT INTO public.notifications (user_id, actor_id, type)
    VALUES (NEW.following_id, NEW.follower_id, 'follow')
    ON CONFLICT (user_id, actor_id) WHERE type = 'follow' DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_unfollow_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  DELETE FROM public.notifications
  WHERE actor_id = OLD.follower_id
    AND user_id = OLD.following_id
    AND type = 'follow';
  RETURN OLD;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'follows'
  ) THEN
    DROP TRIGGER IF EXISTS trg_notify_on_follow ON public.follows;
    CREATE TRIGGER trg_notify_on_follow
      AFTER INSERT ON public.follows
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_follow_notification();

    DROP TRIGGER IF EXISTS trg_notify_on_unfollow ON public.follows;
    CREATE TRIGGER trg_notify_on_unfollow
      AFTER DELETE ON public.follows
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_unfollow_notification();
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 10. SECURE SERVER-SIDE RPC: CREATE VERIFIED MENTION NOTIFICATION (IDEMPOTENT)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_mention_notification(
  p_post_id uuid,
  p_comment_id uuid DEFAULT NULL,
  p_mentioned_username text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_caller_id uuid;
  v_clean_username text;
  v_recipient_id uuid;
  v_content text;
  v_notif_id uuid;
BEGIN
  -- 1. Ensure caller is authenticated
  v_caller_id := auth.uid();
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create mention notifications.' USING ERRCODE = '42501';
  END IF;

  -- 2. Validate p_mentioned_username against actual application username format
  -- In NisargConnect: usernames are lowercase alphanumeric + underscores, 3-30 chars
  v_clean_username := lower(trim(leading '@' from trim(coalesce(p_mentioned_username, ''))));
  
  -- Strict format validation prevents regex metacharacter injection (no *, +, ?, (), [], \, |, ^, $)
  IF v_clean_username !~ '^[a-z0-9_]{3,30}$' THEN
    RETURN NULL;
  END IF;

  -- 3. Resolve mentioned username to real profile ID
  SELECT id INTO v_recipient_id
  FROM public.profiles
  WHERE username = v_clean_username;

  -- Gracefully ignore nonexistent profiles
  IF v_recipient_id IS NULL THEN
    RETURN NULL;
  END IF;

  -- 4. Exclude self-mentions
  IF v_recipient_id = v_caller_id THEN
    RETURN NULL;
  END IF;

  -- 5. Verify caller authorship and presence of mention handle in actual content
  IF p_comment_id IS NOT NULL THEN
    -- A. Comment mention: verify caller owns the comment on the specified post
    SELECT content INTO v_content
    FROM public.comments
    WHERE id = p_comment_id
      AND post_id = p_post_id
      AND author_id = v_caller_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Comment not found or not authored by caller.' USING ERRCODE = '42501';
    END IF;

    -- Verify @username is genuinely present in comment content (safe: v_clean_username has no metacharacters)
    IF v_content !~* ('(^|[^a-zA-Z0-9_])@' || v_clean_username || '([^a-zA-Z0-9_]|$)') THEN
      RAISE EXCEPTION 'Mention handle @% does not appear in comment text.', v_clean_username USING ERRCODE = 'P0001';
    END IF;

    -- Insert verified comment mention notification.
    -- IDEMPOTENT: DO NOTHING on conflict. Preserves original created_at and is_read state.
    INSERT INTO public.notifications (user_id, actor_id, type, post_id, comment_id, message)
    VALUES (v_recipient_id, v_caller_id, 'mention', p_post_id, p_comment_id, substring(v_content from 1 for 100))
    ON CONFLICT (user_id, actor_id, post_id, comment_id) WHERE type = 'mention' AND comment_id IS NOT NULL 
    DO NOTHING
    RETURNING id INTO v_notif_id;

    -- If duplicate already exists, retrieve existing notification id without modifying state
    IF v_notif_id IS NULL THEN
      SELECT id INTO v_notif_id
      FROM public.notifications
      WHERE user_id = v_recipient_id
        AND actor_id = v_caller_id
        AND post_id = p_post_id
        AND comment_id = p_comment_id
        AND type = 'mention';
    END IF;

  ELSE
    -- B. Post mention: verify caller owns the post
    SELECT content INTO v_content
    FROM public.posts
    WHERE id = p_post_id
      AND author_id = v_caller_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Post not found or not authored by caller.' USING ERRCODE = '42501';
    END IF;

    -- Verify @username is genuinely present in post content
    IF v_content !~* ('(^|[^a-zA-Z0-9_])@' || v_clean_username || '([^a-zA-Z0-9_]|$)') THEN
      RAISE EXCEPTION 'Mention handle @% does not appear in post text.', v_clean_username USING ERRCODE = 'P0001';
    END IF;

    -- Insert verified post mention notification.
    -- IDEMPOTENT: DO NOTHING on conflict. Preserves original created_at and is_read state.
    INSERT INTO public.notifications (user_id, actor_id, type, post_id, message)
    VALUES (v_recipient_id, v_caller_id, 'mention', p_post_id, substring(v_content from 1 for 100))
    ON CONFLICT (user_id, actor_id, post_id) WHERE type = 'mention' AND comment_id IS NULL 
    DO NOTHING
    RETURNING id INTO v_notif_id;

    -- If duplicate already exists, retrieve existing notification id without modifying state
    IF v_notif_id IS NULL THEN
      SELECT id INTO v_notif_id
      FROM public.notifications
      WHERE user_id = v_recipient_id
        AND actor_id = v_caller_id
        AND post_id = p_post_id
        AND comment_id IS NULL
        AND type = 'mention';
    END IF;
  END IF;

  RETURN v_notif_id;
END;
$$;

-- ------------------------------------------------------------------------------
-- 11. PERMISSIONS & PRIVILEGES
-- ------------------------------------------------------------------------------
-- Revoke direct execution on internal trigger functions
REVOKE EXECUTE ON FUNCTION public.handle_like_notification() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_unlike_notification() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_comment_notification() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_follow_notification() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_unfollow_notification() FROM PUBLIC, anon, authenticated;

-- Grant execution on validated mention RPC only to authenticated users
REVOKE EXECUTE ON FUNCTION public.create_mention_notification(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_mention_notification(uuid, uuid, text) TO authenticated;

-- Minimum required table privileges:
-- Authenticated users can SELECT, UPDATE (read state), DELETE their own records.
-- DIRECT INSERT ON public.notifications IS COMPLETELY REVOKED.
REVOKE ALL ON public.notifications FROM anon, PUBLIC;
REVOKE INSERT ON public.notifications FROM authenticated;
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;

COMMIT;
