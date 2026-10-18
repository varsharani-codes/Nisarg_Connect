-- ==============================================================================
-- 04 - Verify Storage Buckets
-- ==============================================================================
-- Purpose: Check whether the required image storage buckets ('avatars', 'posts', 'images')
--          exist in Supabase Storage and verify their upload security policies.
-- Type: READ-ONLY (This query does NOT modify or change any data or storage).
-- When to use: Run this whenever you want to test or troubleshoot profile avatar uploads
--              or community post picture uploads.
-- Safety: 100% Safe. It only runs read-only SELECT queries on the storage catalog.
-- Prerequisites: None.
-- Expected result: 3 clean result sets:
--                  1. A list of all currently provisioned buckets in your project.
--                  2. A checklist showing whether 'avatars', 'posts', and 'images' are
--                     PROVISIONED or MISSING.
--                  3. A list of all storage object security policies.
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Check All Provisioned Storage Buckets
-- ------------------------------------------------------------------------------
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
SELECT 
    expected.bucket_name,
    CASE 
        WHEN b.id IS NOT NULL THEN 'PROVISIONED' 
        ELSE 'MISSING - RUN QUERY 07' 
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
-- 3. Storage Object RLS Policies (Checks rules on storage.objects)
-- ------------------------------------------------------------------------------
SELECT 
    policyname, 
    roles, 
    cmd AS operation, 
    qual AS using_condition, 
    with_check
FROM pg_catalog.pg_policies
WHERE schemaname = 'storage'
ORDER BY policyname;
