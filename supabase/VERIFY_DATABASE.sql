-- ==============================================================================
-- NisargConnect: Live Database Diagnostic & Verification Script (Read-Only)
-- ==============================================================================
-- Run this in Supabase Dashboard -> SQL Editor -> Database (PostgreSQL).
-- DO NOT run in Logs Explorer (ClickHouse).
-- This script contains ONLY read-only SELECT queries; it alters no data or schema.

-- 1. Check all public application tables
SELECT 
    schemaname, 
    tablename, 
    tableowner, 
    hasindexes, 
    hasrules, 
    rowsecurity AS rls_enabled
FROM pg_catalog.pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Check all columns, data types, and nullability for core application tables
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

-- 3. Check Primary Keys and Foreign Key Constraints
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

-- 4. Check all Performance Indexes
SELECT 
    tablename, 
    indexname, 
    indexdef
FROM pg_catalog.pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- 5. Check all Row Level Security (RLS) Policies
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

-- 6. Check Storage Buckets and Storage RLS Policies
SELECT 
    id, 
    name, 
    public, 
    file_size_limit, 
    allowed_mime_types, 
    created_at
FROM storage.buckets
ORDER BY name;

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

-- 7. Quick Row Count Check (Safe read-only row count of existing records)
SELECT 'profiles' AS table_name, count(*) AS total_rows FROM public.profiles
UNION ALL
SELECT 'posts', count(*) FROM public.posts
UNION ALL
SELECT 'saved_posts', count(*) FROM public.saved_posts
UNION ALL
SELECT 'likes', count(*) FROM public.likes
UNION ALL
SELECT 'comments', count(*) FROM public.comments;
