-- ==============================================================================
-- NisargConnect Migration: DB-Backed Challenges & Campaign Enhancements (Corrected)
-- File: supabase/migrations/20261105000000_challenges_and_campaigns.sql
-- Description:
--   1. Creates public.challenges table for platform-wide eco habit challenges.
--   2. Seeds initial standard eco challenges idempotently (ON CONFLICT DO NOTHING).
--   3. Creates public.user_challenges table for tracking user challenge participation,
--      progress counters, and completion timestamps.
--   4. Adds nullable category column to public.campaigns preserving existing data.
--   5. Configures least-privilege Row Level Security (RLS) policies:
--      - Public can view challenges catalog.
--      - Authenticated users can ONLY view, insert, update, and delete their own
--        challenge participation records.
--      - Preserves all existing campaign_participants policies untouched.
--   6. Adds BEFORE INSERT trigger on user_challenges to reject joining inactive
--      challenges, with hardened search_path and revoked direct execute privileges.
--   7. Grants minimum required PostgREST table privileges to anon and authenticated.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. CHALLENGES TABLE & INDEXES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.challenges (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  difficulty text NOT NULL DEFAULT 'Medium',
  duration text NOT NULL DEFAULT '7 Days',
  eco_points integer NOT NULL DEFAULT 50 CHECK (eco_points >= 0),
  target integer NOT NULL DEFAULT 1 CHECK (target > 0),
  icon text NOT NULL DEFAULT 'Trophy',
  category text NOT NULL DEFAULT 'General',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_challenges_is_active ON public.challenges (is_active);
CREATE INDEX IF NOT EXISTS idx_challenges_category ON public.challenges (category);

-- ------------------------------------------------------------------------------
-- 2. SEED INITIAL STANDARD ECO CHALLENGES (Idempotent - Never Overwrite)
-- ------------------------------------------------------------------------------
INSERT INTO public.challenges (id, title, description, difficulty, duration, eco_points, target, icon, category)
VALUES
  ('ch1', 'Carry a reusable bottle', 'Carry a reusable water bottle daily to minimize plastic bottle waste.', 'Easy', '7 Days', 50, 7, 'Droplets', 'Resource Conservation'),
  ('ch2', 'Avoid single-use plastic', 'Refuse single-use plastic bags, straws, and cutlery in daily routines.', 'Medium', '5 Days', 100, 5, 'Ban', 'Waste Management'),
  ('ch3', 'Plant one tree', 'Plant and adopt a sapling in your local community or balcony garden.', 'Hard', '1 Day', 200, 1, 'TreePine', 'Reforestation'),
  ('ch4', 'Use public transport', 'Choose the bus, metro, or carpooling for your daily urban commute.', 'Medium', '7 Days', 150, 7, 'Bus', 'Transit'),
  ('ch5', 'Meatless week', 'Adopt plant-based meals for a week to reduce agricultural carbon and water footprints.', 'Hard', '7 Days', 250, 7, 'Leaf', 'Sustainable Diet')
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 3. USER CHALLENGE PARTICIPATION TABLE & INDEXES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_challenges (
  challenge_id text REFERENCES public.challenges(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0),
  is_completed boolean NOT NULL DEFAULT false,
  joined_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  PRIMARY KEY (challenge_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_challenges_user_id ON public.user_challenges (user_id);
CREATE INDEX IF NOT EXISTS idx_user_challenges_challenge_id ON public.user_challenges (challenge_id);
CREATE INDEX IF NOT EXISTS idx_user_challenges_is_completed ON public.user_challenges (is_completed);

-- ------------------------------------------------------------------------------
-- 4. CAMPAIGN ENHANCEMENTS: CATEGORY COLUMN (Non-destructive)
-- ------------------------------------------------------------------------------
ALTER TABLE public.campaigns 
  ADD COLUMN IF NOT EXISTS category text;

CREATE INDEX IF NOT EXISTS idx_campaigns_category ON public.campaigns (category);

-- ------------------------------------------------------------------------------
-- 5. LEAST-PRIVILEGE ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------

-- A. Challenges RLS: Publicly readable catalog
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Challenges are viewable by everyone." ON public.challenges;
CREATE POLICY "Challenges are viewable by everyone."
  ON public.challenges FOR SELECT
  TO public
  USING (true);

-- B. User Challenges RLS: Strictly private to authenticated owner
ALTER TABLE public.user_challenges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "User challenge participation is viewable by everyone." ON public.user_challenges;
DROP POLICY IF EXISTS "Users can view their own challenge participation." ON public.user_challenges;
CREATE POLICY "Users can view their own challenge participation."
  ON public.user_challenges FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can join challenges." ON public.user_challenges;
CREATE POLICY "Authenticated users can join challenges."
  ON public.user_challenges FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can update their challenge progress." ON public.user_challenges;
CREATE POLICY "Authenticated users can update their challenge progress."
  ON public.user_challenges FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can leave challenges." ON public.user_challenges;
CREATE POLICY "Authenticated users can leave challenges."
  ON public.user_challenges FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Note: All existing public.campaign_participants RLS policies are preserved untouched.

-- ------------------------------------------------------------------------------
-- 6. DATABASE-SIDE PROTECTION: PREVENT JOINING INACTIVE CHALLENGES
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_user_challenge_can_join()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_is_active boolean;
BEGIN
  -- If this is an existing participation row being updated via upsert, allow it
  -- so that existing participants are not blocked if an admin deactivates a challenge.
  IF EXISTS (
    SELECT 1 FROM public.user_challenges
    WHERE challenge_id = NEW.challenge_id AND user_id = NEW.user_id
  ) THEN
    RETURN NEW;
  END IF;

  -- Validate that the referenced challenge exists and is currently active
  SELECT is_active INTO v_is_active
  FROM public.challenges
  WHERE id = NEW.challenge_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Challenge % does not exist.', NEW.challenge_id
      USING ERRCODE = 'foreign_key_violation';
  END IF;

  IF v_is_active IS NOT TRUE THEN
    RAISE EXCEPTION 'Cannot join inactive challenge %.', NEW.challenge_id
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

-- Revoke direct execution privileges from PUBLIC, anon, and authenticated
REVOKE ALL ON FUNCTION public.check_user_challenge_can_join() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_user_challenge_can_join() FROM anon;
REVOKE ALL ON FUNCTION public.check_user_challenge_can_join() FROM authenticated;

-- Attach trigger to public.user_challenges
DROP TRIGGER IF EXISTS trg_check_user_challenge_can_join ON public.user_challenges;
CREATE TRIGGER trg_check_user_challenge_can_join
  BEFORE INSERT ON public.user_challenges
  FOR EACH ROW
  EXECUTE FUNCTION public.check_user_challenge_can_join();

-- ------------------------------------------------------------------------------
-- 7. POSTGREST TABLE PRIVILEGES (Minimum Required Grants)
-- ------------------------------------------------------------------------------
GRANT SELECT ON public.challenges TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_challenges TO authenticated;

COMMIT;
