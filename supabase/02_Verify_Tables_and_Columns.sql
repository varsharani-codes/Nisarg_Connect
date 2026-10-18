-- ==============================================================================
-- 02 - Verify Tables and Columns
-- ==============================================================================
-- Purpose: Verify that all 10 required application tables exist, check their column
--          definitions and data types, and confirm critical foreign key fields.
-- Type: READ-ONLY (This query does NOT modify or change any data or schema).
-- When to use: Run this to check whether any required table or column is missing, or
--              to confirm specific columns like 'comments.author_id' vs 'comments.user_id'.
-- Safety: 100% Safe. It only runs read-only SELECT queries against the database catalog.
-- Prerequisites: None.
-- Expected result: 3 clean result sets:
--                  1. A checklist showing 'EXISTS' for all 10 core tables.
--                  2. A full inventory of all table columns and data types.
--                  3. A verification table confirming critical fields for profiles,
--                     posts, saved posts, likes, and comments.
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Table Existence Checklist (Expected: 10 Core Application Tables)
-- ------------------------------------------------------------------------------
SELECT 
    t.table_name,
    CASE 
        WHEN c.table_name IS NOT NULL THEN 'EXISTS' 
        ELSE 'MISSING' 
    END AS status
FROM (
    VALUES 
        ('profiles'),
        ('posts'),
        ('saved_posts'),
        ('likes'),
        ('comments'),
        ('follows'),
        ('issues'),
        ('eco_actions'),
        ('campaigns'),
        ('campaign_participants')
) AS t(table_name)
LEFT JOIN information_schema.tables c 
  ON c.table_schema = 'public' 
 AND c.table_name = t.table_name
ORDER BY t.table_name;

-- ------------------------------------------------------------------------------
-- 2. Complete Column Inventory (Ordered by Table and Column Position)
-- ------------------------------------------------------------------------------
SELECT 
    table_name,
    ordinal_position AS pos,
    column_name,
    data_type,
    is_nullable,
    coalesce(column_default, 'NONE') AS default_val
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles', 'posts', 'saved_posts', 'likes', 'comments',
    'follows', 'issues', 'eco_actions', 'campaigns', 'campaign_participants'
  )
ORDER BY table_name, ordinal_position;

-- ------------------------------------------------------------------------------
-- 3. Critical Field Verification (Phase 2 & Phase 5 Schema Alignments)
-- ------------------------------------------------------------------------------
SELECT 
    table_name,
    column_name,
    data_type,
    'VERIFIED' AS verification_status
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'profiles' AND column_name IN ('bio', 'city', 'eco_points', 'badges'))
    OR (table_name = 'posts' AND column_name IN ('author_id', 'content', 'image_url'))
    OR (table_name = 'saved_posts' AND column_name IN ('user_id', 'post_id'))
    OR (table_name = 'likes' AND column_name IN ('user_id', 'post_id'))
    OR (table_name = 'comments' AND column_name IN ('author_id', 'post_id', 'content'))
  )
ORDER BY table_name, column_name;
