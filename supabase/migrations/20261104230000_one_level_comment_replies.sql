-- ==============================================================================
-- NisargConnect Migration: One-Level Threaded Comment Replies (Hardened)
-- File: supabase/migrations/20261104230000_one_level_comment_replies.sql
-- Description:
--   1. Adds nullable parent_id column to public.comments referencing public.comments(id)
--      with ON DELETE CASCADE to cleanly remove replies when the parent is deleted.
--   2. Preserves all existing comments as top-level comments (parent_id IS NULL).
--   3. Adds an index on parent_id for efficient reply tree queries and cascade deletes.
--   4. Creates a hardened trigger function to strictly enforce 1-level nesting depth:
--      - Validates parent existence and locks parent row (FOR SHARE) against concurrent modification.
--      - Enforces same-post parentage: parent comment must have parent.post_id = NEW.post_id.
--      - Rejects nested replies: parent must be a root comment (parent.parent_id IS NULL).
--      - Rejects self-referencing relationships (NEW.id = NEW.parent_id).
--      - Protects existing trees: forbids converting a comment with existing replies into a reply.
--      - Forbids altering post_id on a comment that has existing replies.
--      - Sets hardened search_path = pg_catalog, public, pg_temp.
--   5. Revokes direct execution privileges from PUBLIC, anon, and authenticated.
-- ==============================================================================

BEGIN;
Now pause Phase 4 work and inspect Git configuration for my NisargConnect project.

Run read-only checks and report:

1. Is Git initialized?
2. What is the current branch?
3. Does a remote named origin exist?
4. What is the origin repository URL?
5. Are there uncommitted changes?
6. Does .gitignore exclude .env, .env.* (while allowing .env.example), node_modules and dist?
7. Are any environment files or credentials tracked by Git?

Do not display secret values.

IMPORTANT: Do not modify files, commit, push, pull, reset, delete or overwrite anything. This is inspection only.
-- 1. Add parent_id column referencing public.comments(id) on delete cascade
ALTER TABLE public.comments 
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE;

-- 2. Create index on parent_id for efficient reply lookups and cascade operations
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON public.comments (parent_id);

-- 3. Hardened function to strictly enforce one-level threading and tree integrity
CREATE OR REPLACE FUNCTION public.check_one_level_comment_depth()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_parent_parent_id uuid;
  v_parent_post_id uuid;
  v_has_children boolean;
BEGIN
  -- A. Enforce rules when parent_id is specified
  IF NEW.parent_id IS NOT NULL THEN
    -- 1. Prevent self-referencing reply
    IF NEW.id IS NOT NULL AND NEW.id = NEW.parent_id THEN
      RAISE EXCEPTION 'A comment cannot be a reply to itself.'
        USING ERRCODE = 'P0001';
    END IF;

    -- 2. Protect existing reply trees: a comment with existing replies cannot become a reply
    IF TG_OP = 'UPDATE' AND (OLD.parent_id IS NULL OR OLD.parent_id IS DISTINCT FROM NEW.parent_id) THEN
      SELECT EXISTS (
        SELECT 1 FROM public.comments WHERE parent_id = OLD.id
      ) INTO v_has_children;

      IF v_has_children THEN
        RAISE EXCEPTION 'Cannot convert a comment with existing replies into a reply.'
          USING ERRCODE = 'P0001';
      END IF;
    END IF;

    -- 3. Query parent comment with FOR SHARE lock for concurrency safety
    SELECT parent_id, post_id 
    INTO v_parent_parent_id, v_parent_post_id
    FROM public.comments
    WHERE id = NEW.parent_id
    FOR SHARE;

    -- 4. Verify parent comment existence
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Referenced parent comment does not exist.'
        USING ERRCODE = 'P0001';
    END IF;

    -- 5. Enforce same-post parentage: cross-post replies are forbidden
    IF v_parent_post_id IS DISTINCT FROM NEW.post_id THEN
      RAISE EXCEPTION 'Cross-post replies are not allowed: parent comment belongs to a different post.'
        USING ERRCODE = 'P0001';
    END IF;

    -- 6. Enforce strict 1-level depth: parent comment must be top-level (parent_id IS NULL)
    IF v_parent_parent_id IS NOT NULL THEN
      RAISE EXCEPTION 'Nested replies are not allowed: comment replies are limited to 1 level depth.'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- B. Protect existing reply trees against post_id reparenting
  IF TG_OP = 'UPDATE' AND NEW.post_id IS DISTINCT FROM OLD.post_id THEN
    SELECT EXISTS (
      SELECT 1 FROM public.comments WHERE parent_id = OLD.id
    ) INTO v_has_children;

    IF v_has_children THEN
      RAISE EXCEPTION 'Cannot change the post_id of a comment with existing replies.'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 4. Revoke direct execution privileges from PUBLIC, anon, and authenticated
REVOKE ALL ON FUNCTION public.check_one_level_comment_depth() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_one_level_comment_depth() FROM anon;
REVOKE ALL ON FUNCTION public.check_one_level_comment_depth() FROM authenticated;

-- 5. Attach trigger on INSERT and UPDATE of parent_id, post_id
DROP TRIGGER IF EXISTS trg_check_comment_depth ON public.comments;
CREATE TRIGGER trg_check_comment_depth
  BEFORE INSERT OR UPDATE OF parent_id, post_id ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.check_one_level_comment_depth();

COMMIT;
