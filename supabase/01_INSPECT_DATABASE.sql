-- ==============================================================================
-- 01 - Inspect Database
-- ==============================================================================
-- Purpose: Complete read-only health check of your live Supabase PostgreSQL database.
-- Type: READ-ONLY (This query does NOT modify or change any data or schema).
-- When to use: Run this first before making any changes, or whenever you want to see
--              what tables, columns, constraints, and storage buckets currently exist.
-- Safety: 100% Safe. It only runs SELECT statements. It cannot delete data, drop tables,
--         or weaken permissions.
-- Prerequisites: None.
-- Expected result: 8 clean result sets showing:
--                  1. Public tables and RLS security status
--                  2. Table existence checklist for the 10 expected application tables
--                  3. Table columns, data types, nullability, and default values
--                  4. Primary keys, foreign keys, and unique constraints
--                  5. Performance indexes on public tables
--                  6. Row Level Security (RLS) policies on public tables
--                  7. Supabase Storage buckets
--                  8. Supabase Storage object RLS policies
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Table Overview & RLS Status (Checks all tables in public schema)
-- ------------------------------------------------------------------------------
SELECT 
    schemaname, 
    tablename, 
    tableowner, 
    rowsecurity AS rls_enabled,
    hasindexes
FROM pg_catalog.pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- ------------------------------------------------------------------------------
-- 2. Expected Application Table Existence Checklist
-- ------------------------------------------------------------------------------
-- Safely checks whether each of the 10 expected tables exists in public schema.
-- Uses LEFT JOIN against information_schema.tables so missing tables report 'MISSING'
-- without causing a query error.
SELECT 
    expected.table_name,
    CASE 
        WHEN ist.table_name IS NOT NULL THEN 'EXISTS' 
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
) AS expected(table_name)
LEFT JOIN information_schema.tables ist 
  ON ist.table_schema = 'public' 
 AND ist.table_name = expected.table_name
ORDER BY expected.table_name;

-- ------------------------------------------------------------------------------
-- 3. Columns, Types, Nullability, and Defaults for Core Tables
-- ------------------------------------------------------------------------------
SELECT 
    table_name, 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles', 'posts', 'saved_posts', 'likes', 'comments',
    'follows', 'issues', 'eco_actions', 'campaigns', 'campaign_participants'
  )
ORDER BY table_name, ordinal_position;

-- ------------------------------------------------------------------------------
-- 4. Primary Keys, Foreign Keys, and Unique Constraints
-- ------------------------------------------------------------------------------
SELECT
    tc.table_name, 
    kcu.column_name, 
    tc.constraint_type,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule AS on_delete
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
LEFT JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
LEFT JOIN information_schema.referential_constraints AS rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.table_schema = 'public'
  AND tc.constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE')
ORDER BY tc.table_name, tc.constraint_type, kcu.column_name;

-- ------------------------------------------------------------------------------
-- 5. Performance Indexes
-- ------------------------------------------------------------------------------
SELECT 
    tablename, 
    indexname, 
    indexdef
FROM pg_catalog.pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- ------------------------------------------------------------------------------
-- 6. Row Level Security (RLS) Policies on Public Tables
-- ------------------------------------------------------------------------------
SELECT 
    schemaname, 
    tablename, 
    policyname, 
    permissive, 
    roles, 
    cmd AS operation, 
    qual AS using_condition, 
    with_check AS with_check_condition
FROM pg_catalog.pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- ------------------------------------------------------------------------------
-- 7. Supabase Storage Buckets
-- ------------------------------------------------------------------------------
-- Note: Assumes the 'storage' schema and 'storage.buckets' table exist (standard
-- in all Supabase projects). If storage is not initialized or disabled, this query
-- will report that relation 'storage.buckets' does not exist.
SELECT 
    id AS bucket_id, 
    name AS bucket_name, 
    public AS is_public, 
    file_size_limit, 
    allowed_mime_types, 
    created_at
FROM storage.buckets
ORDER BY name;

-- ------------------------------------------------------------------------------
-- 8. Supabase Storage Object Policies
-- ------------------------------------------------------------------------------
-- Note: Queries pg_catalog.pg_policies for security policies under the 'storage' schema.
SELECT 
    schemaname, 
    tablename, 
    policyname, 
    roles, 
    cmd AS operation, 
    qual AS using_condition, 
    with_check
FROM pg_catalog.pg_policies
WHERE schemaname = 'storage'
ORDER BY policyname;
