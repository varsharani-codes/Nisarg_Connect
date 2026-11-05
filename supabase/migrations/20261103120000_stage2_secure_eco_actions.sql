-- ==============================================================================
-- NISARGCONNECT: STAGE 2 SECURE ECO-ACTION DATABASE ARCHITECTURE MIGRATION
-- File: supabase/migrations/20261103120000_stage2_secure_eco_actions.sql
-- Review Status: FINAL REVISED DRAFT PENDING USER REVIEW (DO NOT APPLY DIRECTLY)
-- Safe to Run: Transactional, idempotent catalog seeding, non-destructive guards.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. PRE-FLIGHT INTEGRITY GUARD: HISTORICAL DATA & EXISTING SCHEMA STATE
-- ------------------------------------------------------------------------------
-- Verifies the 3 confirmed historical records using EXISTING columns only
-- (id, user_id, action_type, points_earned, is_verified, created_at).
-- Does NOT reference new columns (action_key, idempotency_key) before they exist.
-- Verifies profile points remain 0 for user 6aef0402-98da-4c6d-b9ca-d77e730ee65f.
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_missing_or_mismatched int;
  v_profile_points int;
BEGIN
  WITH expected_historical(id, user_id, action_type, points_earned, is_verified, created_at) AS (
    VALUES
      ('61ebce63-1202-466f-ad8b-ef61cb6edf34'::uuid, '6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid, 'Active Commute & Emission Reduction'::text, 35::int, false::boolean, '2026-10-18 19:01:27.415928+00'::timestamptz),
      ('9f635fe1-4938-4881-955d-3071b53d2b92'::uuid, '6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid, 'Community Clean Spot Action'::text, 40::int, false::boolean, '2026-10-18 19:01:31.548514+00'::timestamptz),
      ('4e929c16-aa19-48a9-be1a-b0c951a3953e'::uuid, '6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid, 'Planted a tree'::text, 50::int, false::boolean, '2026-10-28 17:17:48.923887+00'::timestamptz)
  )
  SELECT COUNT(*) INTO v_missing_or_mismatched
  FROM expected_historical eh
  LEFT JOIN public.eco_actions ea
    ON ea.id = eh.id
   AND ea.user_id = eh.user_id
   AND ea.action_type = eh.action_type
   AND ea.points_earned = eh.points_earned
   AND ea.is_verified = eh.is_verified
   AND ea.created_at = eh.created_at
  WHERE ea.id IS NULL;

  IF v_missing_or_mismatched > 0 THEN
    RAISE EXCEPTION 'Pre-flight historical guard failed: % expected historical record(s) missing or modified in existing columns.', v_missing_or_mismatched;
  END IF;

  SELECT eco_points INTO v_profile_points
  FROM public.profiles
  WHERE id = '6aef0402-98da-4c6d-b9ca-d77e730ee65f'::uuid;

  IF v_profile_points IS NULL THEN
    RAISE EXCEPTION 'Pre-flight historical guard failed: profile for user 6aef0402-98da-4c6d-b9ca-d77e730ee65f not found.';
  ELSIF v_profile_points <> 0 THEN
    RAISE EXCEPTION 'Pre-flight historical guard failed: expected user profile eco_points = 0, but found %.', v_profile_points;
  END IF;

  RAISE NOTICE 'Pre-flight historical guard passed: 3 historical records verified, profile points remain 0.';
END $$;

-- ------------------------------------------------------------------------------
-- 2. CANONICAL ACTION CATALOG: TABLE, VERIFICATION & NON-DESTRUCTIVE SEEDING
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eco_action_catalog (
  action_key text PRIMARY KEY,
  action_title text NOT NULL,
  points integer NOT NULL CHECK (points >= 0),
  category text NOT NULL,
  is_daily_mission boolean NOT NULL DEFAULT false,
  is_approved boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Catalog safety guard: Abort if existing catalog has conflicting definitions across ALL fields
DO $$
DECLARE
  v_conflict_count int;
BEGIN
  WITH approved_catalog(action_key, action_title, points, category, is_daily_mission, is_approved, is_active) AS (
    VALUES
      ('a1', 'Planted a tree', 50, 'Reforestation', false, true, true),
      ('a2', 'Used public transport', 20, 'Transit', false, true, true),
      ('a3', 'Avoided single-use plastic', 15, 'Waste Management', false, true, true),
      ('a4', 'Saved water', 10, 'Resource Conservation', false, true, true),
      ('a5', 'Recycled waste', 25, 'Waste Management', false, true, true),
      ('a6', 'Cleaned a public area', 40, 'Waste Management', false, true, true),
      ('m_clean_transit', 'Active Commute & Emission Reduction', 35, 'Transit', true, true, true),
      ('m_cleanup_spot', 'Community Clean Spot Action', 40, 'Waste Management', true, true, true),
      ('m_tree_protection', 'Sapling Stewardship & Tree Protection', 0, 'Tree Conservation', true, false, true)
  )
  SELECT COUNT(*) INTO v_conflict_count
  FROM public.eco_action_catalog eac
  JOIN approved_catalog ac ON eac.action_key = ac.action_key
  WHERE eac.action_title IS DISTINCT FROM ac.action_title
     OR eac.points IS DISTINCT FROM ac.points
     OR eac.category IS DISTINCT FROM ac.category
     OR eac.is_daily_mission IS DISTINCT FROM ac.is_daily_mission
     OR eac.is_approved IS DISTINCT FROM ac.is_approved
     OR eac.is_active IS DISTINCT FROM ac.is_active;

  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'Catalog safety check failed: % existing catalog entry/entries conflict with approved definitions.', v_conflict_count;
  END IF;
END $$;

-- Seed canonical actions safely without overwriting existing entries
INSERT INTO public.eco_action_catalog (action_key, action_title, points, category, is_daily_mission, is_approved, is_active)
VALUES
  ('a1', 'Planted a tree', 50, 'Reforestation', false, true, true),
  ('a2', 'Used public transport', 20, 'Transit', false, true, true),
  ('a3', 'Avoided single-use plastic', 15, 'Waste Management', false, true, true),
  ('a4', 'Saved water', 10, 'Resource Conservation', false, true, true),
  ('a5', 'Recycled waste', 25, 'Waste Management', false, true, true),
  ('a6', 'Cleaned a public area', 40, 'Waste Management', false, true, true),
  ('m_clean_transit', 'Active Commute & Emission Reduction', 35, 'Transit', true, true, true),
  ('m_cleanup_spot', 'Community Clean Spot Action', 40, 'Waste Management', true, true, true),
  ('m_tree_protection', 'Sapling Stewardship & Tree Protection', 0, 'Tree Conservation', true, false, true)
ON CONFLICT (action_key) DO NOTHING;

-- Catalog security & public read
ALTER TABLE public.eco_action_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Eco action catalog is viewable by everyone" ON public.eco_action_catalog;
CREATE POLICY "Eco action catalog is viewable by everyone"
  ON public.eco_action_catalog FOR SELECT
  TO public
  USING (true);

REVOKE ALL ON TABLE public.eco_action_catalog FROM PUBLIC, anon, authenticated;
REVOKE INSERT (action_key, action_title, points, category, is_daily_mission, is_approved, is_active, created_at)
  ON TABLE public.eco_action_catalog FROM PUBLIC, anon, authenticated;
REVOKE UPDATE (action_key, action_title, points, category, is_daily_mission, is_approved, is_active, created_at)
  ON TABLE public.eco_action_catalog FROM PUBLIC, anon, authenticated;
REVOKE REFERENCES (action_key, action_title, points, category, is_daily_mission, is_approved, is_active, created_at)
  ON TABLE public.eco_action_catalog FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.eco_action_catalog TO PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------------------
-- 3. SCHEMA ENHANCEMENTS ON public.eco_actions & METADATA VERIFICATION
-- ------------------------------------------------------------------------------
ALTER TABLE public.eco_actions
  ADD COLUMN IF NOT EXISTS action_key text REFERENCES public.eco_action_catalog(action_key),
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS is_daily_mission boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS mission_date date,
  ADD COLUMN IF NOT EXISTS verification_tier text NOT NULL DEFAULT 'legacy_unreviewed'
    CHECK (verification_tier IN ('legacy_unreviewed', 'system_validated', 'community_verified', 'admin_verified'));

-- Post-column addition verification: Ensure historical rows remain untampered and uncredited
DO $$
DECLARE
  v_unwanted_metadata int;
BEGIN
  SELECT COUNT(*) INTO v_unwanted_metadata
  FROM public.eco_actions
  WHERE id IN (
    '61ebce63-1202-466f-ad8b-ef61cb6edf34'::uuid,
    '9f635fe1-4938-4881-955d-3071b53d2b92'::uuid,
    '4e929c16-aa19-48a9-be1a-b0c951a3953e'::uuid
  )
  AND (
    idempotency_key IS NOT NULL 
    OR action_key IS NOT NULL 
    OR is_verified IS NOT FALSE 
    OR verification_tier <> 'legacy_unreviewed'
  );

  IF v_unwanted_metadata > 0 THEN
    RAISE EXCEPTION 'Post-column historical integrity check failed: % historical record(s) have unexpected metadata values.', v_unwanted_metadata;
  END IF;

  RAISE NOTICE 'Post-column historical guard passed: historical rows have NULL idempotency/action_key and legacy_unreviewed tier.';
END $$;

-- Pre-index validation: Ensure existing live data has no duplicate keys or mission claims
DO $$
DECLARE
  v_dup_idempotency int;
  v_dup_daily_mission int;
BEGIN
  SELECT COUNT(*) INTO v_dup_idempotency
  FROM (
    SELECT user_id, idempotency_key
    FROM public.eco_actions
    WHERE idempotency_key IS NOT NULL
    GROUP BY user_id, idempotency_key
    HAVING COUNT(*) > 1
  ) dups;

  IF v_dup_idempotency > 0 THEN
    RAISE EXCEPTION 'Pre-index validation failed: % duplicate idempotency key(s) detected.', v_dup_idempotency;
  END IF;

  SELECT COUNT(*) INTO v_dup_daily_mission
  FROM (
    SELECT user_id, action_key, mission_date
    FROM public.eco_actions
    WHERE is_daily_mission = true AND action_key IS NOT NULL AND mission_date IS NOT NULL
    GROUP BY user_id, action_key, mission_date
    HAVING COUNT(*) > 1
  ) dups;

  IF v_dup_daily_mission > 0 THEN
    RAISE EXCEPTION 'Pre-index validation failed: % duplicate daily mission claim(s) detected.', v_dup_daily_mission;
  END IF;
END $$;

-- Idempotency index: Enforces uniqueness per user for all non-null client submission keys
CREATE UNIQUE INDEX IF NOT EXISTS uq_eco_actions_user_idempotency
  ON public.eco_actions(user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- Daily mission index: Enforces exactly one completion per user per mission per calendar date (Asia/Kolkata)
CREATE UNIQUE INDEX IF NOT EXISTS uq_eco_actions_daily_mission
  ON public.eco_actions(user_id, action_key, mission_date)
  WHERE is_daily_mission = true AND action_key IS NOT NULL;

-- Query performance index for feed and user action queries
CREATE INDEX IF NOT EXISTS idx_eco_actions_user_created
  ON public.eco_actions(user_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 4. REVOKE CLIENT TABLE & COLUMN PRIVILEGES ON public.eco_actions (PRESERVE SELECT)
-- ------------------------------------------------------------------------------
-- A. Revoke all table-level write/administrative privileges from client roles
REVOKE ALL ON TABLE public.eco_actions FROM PUBLIC, anon, authenticated;

-- B. Explicitly revoke any pre-existing column-level INSERT, UPDATE, REFERENCES grants
-- across all columns of eco_actions to ensure no residual column privilege survives.
REVOKE INSERT (
  id, user_id, action_type, points_earned, is_verified, created_at,
  action_key, description, idempotency_key, is_daily_mission, mission_date, verification_tier
) ON TABLE public.eco_actions FROM PUBLIC, anon, authenticated;

REVOKE UPDATE (
  id, user_id, action_type, points_earned, is_verified, created_at,
  action_key, description, idempotency_key, is_daily_mission, mission_date, verification_tier
) ON TABLE public.eco_actions FROM PUBLIC, anon, authenticated;

REVOKE REFERENCES (
  id, user_id, action_type, points_earned, is_verified, created_at,
  action_key, description, idempotency_key, is_daily_mission, mission_date, verification_tier
) ON TABLE public.eco_actions FROM PUBLIC, anon, authenticated;

-- C. Preserve public SELECT access
GRANT SELECT ON TABLE public.eco_actions TO PUBLIC, anon, authenticated;

-- D. Enforce row level security: Retain public SELECT policy, drop insecure INSERT policy
ALTER TABLE public.eco_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can record eco actions." ON public.eco_actions;
DROP POLICY IF EXISTS "Eco actions are viewable by everyone." ON public.eco_actions;

CREATE POLICY "Eco actions are viewable by everyone."
  ON public.eco_actions FOR SELECT
  TO public
  USING (true);

-- ------------------------------------------------------------------------------
-- 5. SECURE PROFILE TABLE & COLUMN PRIVILEGES & DEFENSE-IN-DEPTH TRIGGER
-- ------------------------------------------------------------------------------
-- A. Revoke all table-level write/administrative privileges from client roles
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;

-- B. Explicitly revoke any pre-existing column-level INSERT, UPDATE, REFERENCES grants
-- across ALL columns of public.profiles so no residual privilege survives in pg_attribute.attacl.
REVOKE INSERT (id, username, full_name, avatar_url, bio, city, eco_points, badges, created_at)
  ON TABLE public.profiles FROM PUBLIC, anon, authenticated;

REVOKE UPDATE (id, username, full_name, avatar_url, bio, city, eco_points, badges, created_at)
  ON TABLE public.profiles FROM PUBLIC, anon, authenticated;

REVOKE REFERENCES (id, username, full_name, avatar_url, bio, city, eco_points, badges, created_at)
  ON TABLE public.profiles FROM PUBLIC, anon, authenticated;

-- C. Grant column-specific INSERT strictly for legitimate registration / profile creation fields
GRANT INSERT (id, username, full_name, avatar_url, bio, city)
  ON TABLE public.profiles TO authenticated;

-- D. Grant column-specific UPDATE strictly for legitimate user-editable fields
GRANT UPDATE (username, full_name, avatar_url, bio, city)
  ON TABLE public.profiles TO authenticated;

-- E. Preserve public SELECT access on profiles
GRANT SELECT ON TABLE public.profiles TO PUBLIC, anon, authenticated;

-- F. Defense-in-depth trigger: Enforces immutability on update and safe defaults on insert
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Prevent client injection of eco_points or badges during direct profile insert
    new.eco_points := 0;
    -- Actual column type established across all project schema references is text[] with default '{}'
    new.badges := COALESCE(new.badges, '{}'::text[]);
    new.created_at := pg_catalog.now();
  ELSIF TG_OP = 'UPDATE' THEN
    -- Ensure immutable identity and audit fields cannot be altered
    new.id := old.id;
    new.created_at := old.created_at;
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_update_protect ON public.profiles;
CREATE TRIGGER on_profile_update_protect
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_fields();

-- ------------------------------------------------------------------------------
-- 6. AUTHORITATIVE record_eco_action RPC FUNCTION
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_eco_action(
    p_action_key text,
    p_description text,
    p_idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_action_key text;
  v_action_title text;
  v_points integer;
  v_is_daily_mission boolean;
  v_is_approved boolean;
  v_today_ist date;
  v_mission_date date;
  v_existing_id uuid;
  v_existing_action_key text;
  v_existing_action_title text;
  v_existing_points integer;
  v_existing_created_at timestamptz;
  v_total_points integer;
  v_new_id uuid;
  v_new_created_at timestamptz;
  v_constraint_name text;
BEGIN
  -- 1. Authentication boundary: Authoritative user identity
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to record eco-actions.' USING ERRCODE = '42501';
  END IF;

  -- 2. Input validation & length limits
  IF p_idempotency_key IS NULL OR pg_catalog.length(pg_catalog.btrim(p_idempotency_key)) = 0 THEN
    RAISE EXCEPTION 'Mandatory idempotency key missing.' USING ERRCODE = 'P0001';
  END IF;

  IF pg_catalog.length(p_idempotency_key) > 128 THEN
    RAISE EXCEPTION 'Idempotency key exceeds maximum length of 128 characters.' USING ERRCODE = 'P0001';
  END IF;

  IF p_action_key IS NULL OR pg_catalog.length(pg_catalog.btrim(p_action_key)) = 0 THEN
    RAISE EXCEPTION 'Mandatory action key missing.' USING ERRCODE = 'P0001';
  END IF;

  IF pg_catalog.length(p_action_key) > 64 THEN
    RAISE EXCEPTION 'Action key exceeds maximum length of 64 characters.' USING ERRCODE = 'P0001';
  END IF;

  IF p_description IS NOT NULL AND pg_catalog.length(p_description) > 1000 THEN
    RAISE EXCEPTION 'Description exceeds maximum length of 1000 characters.' USING ERRCODE = 'P0001';
  END IF;

  -- 3. Idempotency pre-check: Return original recorded result on retry
  -- Executed BEFORE catalog validation so idempotent replays are never blocked
  -- by subsequent catalog archival or deactivation.
  SELECT id, action_key, action_type, points_earned, created_at
  INTO v_existing_id, v_existing_action_key, v_existing_action_title, v_existing_points, v_existing_created_at
  FROM public.eco_actions
  WHERE user_id = v_user_id AND idempotency_key = p_idempotency_key;

  IF v_existing_id IS NOT NULL THEN
    -- Verify that the requested canonical action key matches the stored action key
    IF v_existing_action_key IS DISTINCT FROM p_action_key THEN
      RAISE EXCEPTION 'Idempotency key "%" was already used for a different eco-action ("%").',
        p_idempotency_key, v_existing_action_title USING ERRCODE = 'P0001';
    END IF;

    SELECT eco_points INTO v_total_points
    FROM public.profiles
    WHERE id = v_user_id;

    RETURN jsonb_build_object(
      'action_id', v_existing_id,
      'action_key', coalesce(v_existing_action_key, p_action_key),
      'action_title', v_existing_action_title,
      'points_awarded', v_existing_points,
      'created_at', v_existing_created_at,
      'already_recorded', true,
      'total_eco_points', coalesce(v_total_points, 0)
    );
  END IF;

  -- 4. Server-authoritative action resolution: Canonical action_key lookup only
  SELECT action_key, action_title, points, is_daily_mission, is_approved
  INTO v_action_key, v_action_title, v_points, v_is_daily_mission, v_is_approved
  FROM public.eco_action_catalog
  WHERE action_key = p_action_key
    AND is_active = true;

  IF v_action_key IS NULL THEN
    RAISE EXCEPTION 'Action "%" is not recognized in approved catalog.', p_action_key USING ERRCODE = 'P0001';
  END IF;

  IF NOT v_is_approved THEN
    RAISE EXCEPTION 'Action "%" is not approved for eco-points award.', v_action_title USING ERRCODE = 'P0001';
  END IF;

  -- 5. Daily mission limits: Compute date in Asia/Kolkata timezone (+05:30)
  IF v_is_daily_mission THEN
    v_today_ist := (pg_catalog.timezone('Asia/Kolkata', pg_catalog.now()))::date;
    v_mission_date := v_today_ist;

    SELECT id INTO v_existing_id
    FROM public.eco_actions
    WHERE user_id = v_user_id
      AND action_key = v_action_key
      AND mission_date = v_today_ist;

    IF v_existing_id IS NOT NULL THEN
      RAISE EXCEPTION 'Daily mission "%" has already been completed today (Asia/Kolkata).', v_action_title USING ERRCODE = 'P0001';
    END IF;
  ELSE
    v_mission_date := NULL;
  END IF;

  -- 6. Lock profile row exclusively to serialize concurrent points updates
  PERFORM id
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  -- 7. Insert authoritative eco-action record
  INSERT INTO public.eco_actions (
    user_id,
    action_key,
    action_type,
    points_earned,
    description,
    idempotency_key,
    is_daily_mission,
    mission_date,
    is_verified,
    verification_tier,
    created_at
  ) VALUES (
    v_user_id,
    v_action_key,
    v_action_title,
    v_points,
    p_description,
    p_idempotency_key,
    v_is_daily_mission,
    v_mission_date,
    true,
    'system_validated',
    pg_catalog.now()
  )
  RETURNING id, created_at INTO v_new_id, v_new_created_at;

  -- 8. Increment user eco_points authoritatively
  UPDATE public.profiles
  SET eco_points = coalesce(eco_points, 0) + v_points
  WHERE id = v_user_id
  RETURNING eco_points INTO v_total_points;

  -- 9. Return structured response matching frontend contract
  RETURN jsonb_build_object(
    'action_id', v_new_id,
    'action_key', v_action_key,
    'action_title', v_action_title,
    'points_awarded', v_points,
    'created_at', v_new_created_at,
    'already_recorded', false,
    'total_eco_points', coalesce(v_total_points, 0)
  );

EXCEPTION
  -- Handle race conditions: Catch unique_violation (23505) and resolve safely
  WHEN unique_violation THEN
    -- 1. On ANY unique_violation, first check if this request is an idempotent replay
    -- of an already-committed action. We query by (user_id, idempotency_key) first because
    -- if both the idempotency index and daily-mission index are violated simultaneously in a race,
    -- PostgreSQL only reports one constraint name depending on internal index evaluation order.
    SELECT id, action_key, action_type, points_earned, created_at
    INTO v_existing_id, v_existing_action_key, v_existing_action_title, v_existing_points, v_existing_created_at
    FROM public.eco_actions
    WHERE user_id = v_user_id AND idempotency_key = p_idempotency_key;

    IF v_existing_id IS NOT NULL THEN
      -- Reject reuse if canonical action key differs (NULL-safe)
      IF v_existing_action_key IS DISTINCT FROM p_action_key THEN
        RAISE EXCEPTION 'Idempotency key "%" was already used for a different eco-action ("%").',
          p_idempotency_key, v_existing_action_title USING ERRCODE = 'P0001';
      END IF;

      SELECT eco_points INTO v_total_points FROM public.profiles WHERE id = v_user_id;
      RETURN jsonb_build_object(
        'action_id', v_existing_id,
        'action_key', coalesce(v_existing_action_key, p_action_key),
        'action_title', v_existing_action_title,
        'points_awarded', v_existing_points,
        'created_at', v_existing_created_at,
        'already_recorded', true,
        'total_eco_points', coalesce(v_total_points, 0)
      );
    END IF;

    -- 2. No matching idempotency record exists. Inspect the constraint name to detect daily mission limit
    GET STACKED DIAGNOSTICS v_constraint_name = CONSTRAINT_NAME;

    IF v_constraint_name = 'uq_eco_actions_daily_mission' THEN
      RAISE EXCEPTION 'Daily mission "%" has already been completed today (Asia/Kolkata).',
        v_action_title USING ERRCODE = 'P0001';
    END IF;

    -- 3. Re-raise every other unique violation unchanged (e.g. primary key pkey collision)
    RAISE;
END;
$$;

-- Function ownership & privilege hardening
ALTER FUNCTION public.record_eco_action(text, text, text) OWNER TO postgres;

-- Grant EXECUTE exclusively to authenticated client role (revoke from PUBLIC, anon, service_role)
REVOKE ALL ON FUNCTION public.record_eco_action(text, text, text) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.record_eco_action(text, text, text) TO authenticated;

COMMIT;
