-- ==============================================================================
-- NISARGCONNECT: 01_VERIFY_TABLES_AND_COLUMNS
-- Purpose: Verify exact table names, columns, data types, nullability, and 
--          critical foreign key columns (e.g., comments.author_id).
-- Operation: READ-ONLY (No data or schema is modified)
-- Safe to run repeatedly: YES
-- Prerequisites: None
-- Expected Result: 3 clean result sets:
--                  1. Table existence checklist for the 10 expected application tables (EXISTS / MISSING).
--                  2. Detailed column inventory across all core tables (data type, nullability, defaults).
--                  3. Inspection of critical fields in profiles, posts, saved_posts, likes, and comments currently present in the schema.
-- Note: Listing present columns verifies existence in information_schema; it does not claim absent columns were checked.
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Table Existence Check (Expected: 10 Core Application Tables)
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
-- 2. Detailed Column Inventory (Ordered by Table and Position)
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
-- 3. Critical Field Presence Inspection (Phase 2 & Phase 5 Schema Alignments)
-- ------------------------------------------------------------------------------
-- Reports critical columns currently present in information_schema.columns.
SELECT 
    table_name,
    column_name,
    data_type,
    'PRESENT IN SCHEMA' AS presence_status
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
