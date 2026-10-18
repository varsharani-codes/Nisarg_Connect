-- ==============================================================================
-- NISARGCONNECT: 05_VERIFY_DATABASE_AFTER_CHANGES
-- Purpose: Comprehensive read-only post-migration health check.
--          Validates table existence, RLS enablement, critical columns,
--          unique constraints, and storage bucket provisioning.
-- Operation: READ-ONLY (No data or schema is modified)
-- Safe to run repeatedly: YES
-- Prerequisites: None
-- Expected Result: 5 clean result sets:
--                  1. Table RLS status (reports PASS: RLS ENABLED, FAIL: RLS DISABLED, or FAIL: TABLE MISSING).
--                  2. Critical column alignment check (reports PASS: PRESENT or FAIL: MISSING).
--                  3. Unique constraints verification on saved_posts and likes on (user_id, post_id) (PASS: ENFORCED or FAIL: MISSING).
--                  4. Storage bucket provisioning check (reports PASS: PUBLICLY ACTIVE, FAIL: PRIVATE (NEEDS PUBLIC), or FAIL: BUCKET MISSING).
--                  5. Expected application table existence checklist (reports PASS: TABLE EXISTS, FAIL: TABLE MISSING, or FAIL: NOT A BASE TABLE).
-- Note: Does not claim that RLS enablement alone guarantees application security,
--       nor does it assume row counts alone prove preservation without baseline data.
-- Limitation Note: Section 4 directly queries 'storage.buckets'. In PostgreSQL, static SQL
--                  resolves table identifiers at parse/compile time; if the Supabase Storage
--                  extension is not installed or 'storage.buckets' does not exist, PostgreSQL
--                  will raise error 42P01 (relation does not exist). In standard Supabase
--                  environments, this table is provisioned automatically when Storage is active.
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
        WHEN pt.rowsecurity = true THEN 'PASS: RLS ENABLED'
        ELSE 'FAIL: RLS DISABLED'
    END AS rls_status,
    coalesce(pt.rowsecurity::text, 'N/A') AS row_security_enabled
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
-- Verifies column presence and data types in information_schema.columns.
-- Note: Validates column existence only; foreign key constraints are not evaluated here.
SELECT 
    check_item.tbl AS table_name,
    check_item.col AS column_name,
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
        ('posts', 'author_id', 'Posts Author ID Column (FK Target)'),
        ('posts', 'content', 'Posts Content'),
        ('saved_posts', 'user_id', 'Saved Posts User ID'),
        ('saved_posts', 'post_id', 'Saved Posts Post ID'),
        ('likes', 'user_id', 'Likes User ID'),
        ('likes', 'post_id', 'Likes Post ID'),
        ('comments', 'author_id', 'Comments Author ID Column (Canonical FK Target)')
) AS check_item(tbl, col, description)
LEFT JOIN information_schema.columns col
  ON col.table_schema = 'public'
 AND col.table_name = check_item.tbl
 AND col.column_name = check_item.col
ORDER BY check_item.tbl, check_item.col;

-- ------------------------------------------------------------------------------
-- 3. Unique Constraints & Indexes Verification (Prevents duplicate likes & saved posts)
-- ------------------------------------------------------------------------------
-- Explicitly checks whether the required UNIQUE constraint or equivalent UNIQUE index
-- exists on the intended column pairs:
--   - saved_posts (user_id, post_id)
--   - likes (user_id, post_id)
-- Reports PASS: ENFORCED only when uniqueness is enforced across the intended column pair.
-- Reports FAIL: MISSING when the constraint or index is absent, partial, or defined on different columns.
SELECT 
    target.table_name,
    target.expected_columns,
    coalesce(string_agg(matched.enforcement_name, ', '), 'NONE') AS detected_constraint_or_index,
    CASE 
        WHEN count(matched.enforcement_name) > 0 THEN 'PASS: ENFORCED'
        ELSE 'FAIL: MISSING'
    END AS status
FROM (
    VALUES 
        ('saved_posts', 'user_id, post_id'),
        ('likes', 'user_id, post_id')
) AS target(table_name, expected_columns)
LEFT JOIN (
    -- 1. Explicit UNIQUE table constraints from information_schema (matches schema, table, and constraint name)
    SELECT 
        tc.table_name,
        tc.constraint_name AS enforcement_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name
     AND tc.table_schema = kcu.table_schema
     AND tc.table_name = kcu.table_name
    WHERE tc.table_schema = 'public'
      AND tc.constraint_type = 'UNIQUE'
      AND tc.table_name IN ('saved_posts', 'likes')
    GROUP BY tc.table_name, tc.constraint_name
    HAVING string_agg(kcu.column_name, ', ' ORDER BY kcu.column_name) = 'post_id, user_id'
       AND count(*) = 2

    UNION

    -- 2. Qualifying UNIQUE indexes verified through PostgreSQL 15+ catalog metadata
    --    (covers standalone unique indexes as well as indexes that back UNIQUE constraints):
    --    - Must enforce uniqueness (indisunique = true)
    --    - Must be valid and ready for query use (indisvalid = true AND indisready = true)
    --    - Must be non-partial (indpred IS NULL, applies to all rows)
    --    - Must NOT be an expression index (indexprs IS NULL, simple column references only)
    --    - Must have exactly 2 key columns (indnkeyatts = 2, excluding any INCLUDE columns)
    --    - Directly resolves the 1st and 2nd key attribute numbers (indkey[1] and indkey[2])
    --      to live columns in pg_attribute on the table relation (tbl.oid),
    --      confirming exact match to ('user_id', 'post_id') in either order.
    SELECT 
        tbl.relname AS table_name,
        idx_cls.relname AS enforcement_name
    FROM pg_catalog.pg_index pi
    JOIN pg_catalog.pg_class tbl 
      ON tbl.oid = pi.indrelid
    JOIN pg_catalog.pg_namespace ns 
      ON ns.oid = tbl.relnamespace
    JOIN pg_catalog.pg_class idx_cls 
      ON idx_cls.oid = pi.indexrelid
    JOIN pg_catalog.pg_attribute a1
      ON a1.attrelid = tbl.oid
     AND a1.attnum = pi.indkey[1]
     AND a1.attnum > 0
     AND NOT a1.attisdropped
    JOIN pg_catalog.pg_attribute a2
      ON a2.attrelid = tbl.oid
     AND a2.attnum = pi.indkey[2]
     AND a2.attnum > 0
     AND NOT a2.attisdropped
    WHERE ns.nspname = 'public'
      AND tbl.relname IN ('saved_posts', 'likes')
      AND pi.indisunique = true           -- Must enforce uniqueness
      AND pi.indisvalid = true            -- Must be valid (not a failed concurrent build)
      AND pi.indisready = true            -- Must be ready for query use
      AND pi.indpred IS NULL              -- Must be non-partial (indpred IS NULL means no WHERE clause)
      AND pi.indexprs IS NULL             -- Must NOT be an expression index (indexprs IS NULL means simple column refs only)
      AND pi.indnkeyatts = 2              -- Must have exactly 2 key columns (excluding any INCLUDE columns)
      AND (
          (a1.attname = 'user_id' AND a2.attname = 'post_id')
          OR
          (a1.attname = 'post_id' AND a2.attname = 'user_id')
      )
) AS matched
  ON matched.table_name = target.table_name
GROUP BY target.table_name, target.expected_columns
ORDER BY target.table_name;

-- ------------------------------------------------------------------------------
-- 4. Storage Bucket Provisioning Check
-- ------------------------------------------------------------------------------
-- Limitation Note: Directly references 'storage.buckets'. In PostgreSQL, static SQL table
-- identifiers are validated during query compilation (semantic analysis); if the Supabase
-- Storage extension is not enabled or the relation 'storage.buckets' does not exist,
-- PostgreSQL will raise error 42P01 (relation does not exist). This cannot be circumvented
-- in static SQL without dynamic SQL or procedural blocks (which are omitted to keep the script
-- strictly read-only and simple). In standard Supabase projects, 'storage.buckets' exists by default.
SELECT 
    req.bucket_name,
    CASE 
        WHEN b.id IS NULL THEN 'FAIL: BUCKET MISSING'
        WHEN coalesce(b.public, false) = true THEN 'PASS: PUBLICLY ACTIVE'
        ELSE 'FAIL: PRIVATE (NEEDS PUBLIC)'
    END AS bucket_status,
    coalesce(b.public::text, 'N/A') AS is_public,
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
-- 5. Application Table Existence Checklist
-- ------------------------------------------------------------------------------
-- Safely verifies that all 10 expected application base tables exist in the public schema.
-- Uses LEFT JOIN against information_schema.tables so missing tables report 'FAIL: TABLE MISSING'
-- without causing query failure.
-- Validates table_type = 'BASE TABLE' to ensure views are not misclassified as physical tables.
SELECT 
    expected.table_name,
    CASE 
        WHEN ist.table_name IS NULL THEN 'FAIL: TABLE MISSING'
        WHEN ist.table_type = 'BASE TABLE' THEN 'PASS: TABLE EXISTS'
        ELSE 'FAIL: NOT A BASE TABLE (' || ist.table_type || ')'
    END AS table_existence_status,
    coalesce(ist.table_type, 'N/A') AS detected_table_type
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
