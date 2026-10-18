-- ==============================================================================
-- 03 - Verify RLS and Policies
-- ==============================================================================
-- Purpose: Inspect Row Level Security (RLS) across all application tables and verify
--          that security rules exist for viewing, inserting, updating, and deleting rows.
-- Type: READ-ONLY (This query does NOT modify or change any data or schema).
-- When to use: Run this to confirm that your database is properly secured and that
--              no table is accidentally unprotected or open to unauthorized writes.
-- Safety: 100% Safe. It only runs read-only SELECT queries against the database catalog.
-- Prerequisites: None.
-- Expected result: 3 clean result sets:
--                  1. Security status showing 'ACTIVE (SECURE)' for all 10 tables.
--                  2. Complete list of all active RLS policies with their commands and roles.
--                  3. A policy coverage matrix showing how many SELECT, INSERT, UPDATE,
--                     and DELETE rules exist for each table.
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Check Row Level Security (RLS) Status on Every Application Table
-- ------------------------------------------------------------------------------
SELECT 
    t.table_name,
    CASE 
        WHEN pt.rowsecurity = true THEN 'ACTIVE (SECURE)' 
        WHEN pt.rowsecurity = false THEN 'DISABLED (UNSECURED!)' 
        ELSE 'TABLE NOT FOUND' 
    END AS rls_status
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
LEFT JOIN pg_catalog.pg_tables pt 
  ON pt.schemaname = 'public' 
 AND pt.tablename = t.table_name
ORDER BY t.table_name;

-- ------------------------------------------------------------------------------
-- 2. Inspect Active RLS Policies on Public Tables
-- ------------------------------------------------------------------------------
SELECT 
    tablename, 
    policyname, 
    roles, 
    cmd AS operation, 
    qual AS using_expression, 
    with_check AS with_check_expression
FROM pg_catalog.pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd, policyname;

-- ------------------------------------------------------------------------------
-- 3. Policy Coverage Matrix (Checks if tables have at least 1 SELECT and 1 INSERT)
-- ------------------------------------------------------------------------------
SELECT 
    tablename,
    count(*) AS total_policies,
    count(*) FILTER (WHERE cmd = 'SELECT') AS select_policies,
    count(*) FILTER (WHERE cmd = 'INSERT') AS insert_policies,
    count(*) FILTER (WHERE cmd = 'UPDATE') AS update_policies,
    count(*) FILTER (WHERE cmd = 'DELETE') AS delete_policies
FROM pg_catalog.pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;
