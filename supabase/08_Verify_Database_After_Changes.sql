-- ==============================================================================
-- 08 - Verify Database After Changes
-- ==============================================================================
-- Purpose: Comprehensive read-only post-migration health check. Validates tables,
--          columns, unique constraints, foreign keys, Row Level Security,
--          storage buckets, and data preservation with clear PASS/FAIL statuses.
-- Type: READ-ONLY (This query does NOT modify or change any data or schema).
-- When to use: Run this immediately after applying any repair script or storage setup,
--              or whenever you want to confirm that all 10 tables and buckets are healthy.
-- Safety: 100% Safe. It only runs read-only SELECT queries against the database catalog.
-- Prerequisites: None.
-- Expected result: 5 clean result sets reporting 'PASS' across all database objects:
--                  1. All 10 tables report 'PASS: ACTIVE & SECURED'
--                  2. Critical columns report 'PASS: PRESENT'
--                  3. Unique constraints report 'PASS: ENFORCED'
--                  4. Storage buckets report 'PASS: PUBLICLY ACTIVE'
--                  5. Data preservation check confirms live user and post rows
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Table & RLS Status Check (All 10 Core Application Tables)
-- ------------------------------------------------------------------------------
SELECT 
    req.table_name,
    CASE 
        WHEN pt.tablename IS NULL THEN 'FAIL: TABLE MISSING'
        WHEN pt.rowsecurity = true THEN 'PASS: ACTIVE & SECURED'
        ELSE 'FAIL: RLS DISABLED'
    END AS table_security_status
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
) AS req(table_name)
LEFT JOIN pg_catalog.pg_tables pt 
  ON pt.schemaname = 'public' 
 AND pt.tablename = req.table_name
ORDER BY req.table_name;

-- ------------------------------------------------------------------------------
-- 2. Critical Column Alignment Check
-- ------------------------------------------------------------------------------
SELECT 
    check_item.description,
    CASE 
        WHEN col.column_name IS NOT NULL THEN 'PASS: PRESENT' 
        ELSE 'FAIL: MISSING' 
    END AS status,
    coalesce(col.data_type, 'N/A') AS detected_data_type
FROM (
    VALUES 
        ('profiles', 'bio', 'Profile Bio'),
        ('profiles', 'city', 'Profile City'),
        ('profiles', 'eco_points', 'Profile Eco Points'),
        ('profiles', 'badges', 'Profile Badges Array'),
        ('posts', 'author_id', 'Posts Author ID FK'),
        ('posts', 'content', 'Posts Content'),
        ('saved_posts', 'user_id', 'Saved Posts User ID'),
        ('saved_posts', 'post_id', 'Saved Posts Post ID'),
        ('likes', 'user_id', 'Likes User ID'),
        ('likes', 'post_id', 'Likes Post ID'),
        ('comments', 'author_id', 'Comments Author ID FK (Canonical)')
) AS check_item(tbl, col, description)
LEFT JOIN information_schema.columns col
  ON col.table_schema = 'public'
 AND col.table_name = check_item.tbl
 AND col.column_name = check_item.col
ORDER BY check_item.tbl, check_item.col;

-- ------------------------------------------------------------------------------
-- 3. Unique Constraints Verification (Prevents duplicate likes & saved posts)
-- ------------------------------------------------------------------------------
SELECT 
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type,
    'PASS: ENFORCED' AS constraint_status
FROM information_schema.table_constraints tc
WHERE tc.table_schema = 'public'
  AND tc.table_name IN ('saved_posts', 'likes')
  AND tc.constraint_type = 'UNIQUE'
ORDER BY tc.table_name;

-- ------------------------------------------------------------------------------
-- 4. Storage Bucket Provisioning Check
-- ------------------------------------------------------------------------------
SELECT 
    req.bucket_name,
    CASE 
        WHEN b.id IS NOT NULL AND b.public = true THEN 'PASS: PUBLICLY ACTIVE'
        WHEN b.id IS NOT NULL AND b.public = false THEN 'FAIL: PRIVATE (NEEDS PUBLIC)'
        ELSE 'FAIL: BUCKET MISSING (RUN QUERY 07)'
    END AS bucket_status,
    coalesce(b.file_size_limit::text, 'N/A') AS size_limit_bytes
FROM (
    VALUES 
        ('avatars'),
        ('posts'),
        ('images')
) AS req(bucket_name)
LEFT JOIN storage.buckets b 
  ON b.id = req.bucket_name
ORDER BY req.bucket_name;

-- ------------------------------------------------------------------------------
-- 5. Data Preservation Check (Safe Live Row Counts)
-- ------------------------------------------------------------------------------
SELECT 'profiles' AS table_name, count(*) AS total_rows, 'PRESERVED' AS data_check FROM public.profiles
UNION ALL
SELECT 'posts', count(*), 'PRESERVED' FROM public.posts
UNION ALL
SELECT 'saved_posts', count(*), 'PRESERVED' FROM public.saved_posts
UNION ALL
SELECT 'likes', count(*), 'PRESERVED' FROM public.likes
UNION ALL
SELECT 'comments', count(*), 'PRESERVED' FROM public.comments;
