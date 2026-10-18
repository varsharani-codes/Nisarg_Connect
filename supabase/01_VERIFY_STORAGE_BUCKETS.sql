-- ==============================================================================
-- NISARGCONNECT: 01_VERIFY_STORAGE_BUCKETS
-- Purpose: Inspect Supabase Storage buckets ('avatars', 'posts', 'images')
--          and verify storage Row Level Security policies on storage.objects.
-- Operation: READ-ONLY (No data or schema is modified)
-- Safe to run repeatedly: YES
-- Prerequisites: None
-- Expected Result: 3 clean result sets:
--                  1. Complete list of all provisioned storage buckets with visibility and size limits.
--                  2. Provisioning status checklist for the 3 expected application buckets (avatars, posts, images).
--                  3. Active storage Row Level Security policies on storage.objects.
-- Limitation Note: Direct queries to 'storage.buckets' in sections 1 and 2 require that
--                  the Supabase Storage extension is enabled and the 'storage' schema exists.
--                  In PostgreSQL, static SQL resolves table identifiers during query compilation
--                  (semantic analysis). If the relation 'storage.buckets' does not exist in the
--                  catalog, PostgreSQL will raise error 42P01 (relation does not exist) rather
--                  than returning an empty result set. Static SQL cannot conditionally bypass
--                  missing relations without dynamic SQL (EXECUTE) or procedural blocks, which
--                  are intentionally avoided here to keep verification scripts safe, transparent,
--                  and strictly read-only. In standard Supabase projects, 'storage.buckets' is
--                  provisioned automatically whenever Supabase Storage is active.
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Check All Provisioned Storage Buckets
-- ------------------------------------------------------------------------------
-- Limitation Note: Directly queries storage.buckets. Requires Supabase Storage extension.
-- If storage is uninitialized or disabled, this query will fail with error 42P01.
SELECT 
    id, 
    name, 
    public AS is_public, 
    file_size_limit, 
    allowed_mime_types, 
    created_at
FROM storage.buckets
ORDER BY name;

-- ------------------------------------------------------------------------------
-- 2. Verify Expected NisargConnect Buckets (avatars, posts, images)
-- ------------------------------------------------------------------------------
-- Checks whether avatars, posts, and images are provisioned in storage.buckets.
-- Limitation Note: Directly references storage.buckets. If the relation does not exist,
-- PostgreSQL compile-time table resolution will raise error 42P01.
SELECT 
    expected.bucket_name,
    CASE 
        WHEN b.id IS NOT NULL THEN 'PROVISIONED' 
        ELSE 'MISSING' 
    END AS provisioning_status,
    coalesce(b.public::text, 'N/A') AS is_public,
    coalesce(b.file_size_limit::text, 'N/A') AS size_limit_bytes
FROM (
    VALUES 
        ('avatars'),
        ('posts'),
        ('images')
) AS expected(bucket_name)
LEFT JOIN storage.buckets b 
  ON b.id = expected.bucket_name
ORDER BY expected.bucket_name;

-- ------------------------------------------------------------------------------
-- 3. Storage Object RLS Policies (Checks storage.objects)
-- ------------------------------------------------------------------------------
-- Note: Queries pg_catalog.pg_policies for security policies under the 'storage' schema.
-- This query uses pg_catalog and remains parse-safe regardless of storage status.
SELECT 
    policyname, 
    roles, 
    cmd AS operation, 
    qual AS using_condition, 
    with_check
FROM pg_catalog.pg_policies
WHERE schemaname = 'storage'
ORDER BY policyname;
